/** Data import (JSON/CSV/TSV), column mapping, contact sheet and PNG export. */
import { parseTable, autoMap, applyMapping } from '../data/csvImport.js';
import { createSeriesItems, extractFields, hasSystemPlaceholders, parseJsonRecords } from '../data/merge.js';
import { renderPrintCanvas } from '../render/printCanvas.js';
import { buildScene, warningElementIds, WARNING_LABELS } from '../render/scene.js';
import { renderCarrierCanvas } from '../render/printCanvas.js';
import { ensureTemplateSvgRasters, onSvgRasterReady } from '../render/svgRaster.js';
import { calculateLayout, packSeries } from '../model/layout.js';
import { h, select, toast, downloadBlob } from './dom.js';

const MAX_SHEET_HEIGHT = 16_000;
const SHEET_GAP = 16;

/** Lays canvases out in a grid; returns one canvas per page so browser size limits are not exceeded. */
export function composeContactSheets(canvases, columns) {
  const cellW = Math.max(...canvases.map((c) => c.width));
  const cellH = Math.max(...canvases.map((c) => c.height));
  const cols = Math.max(1, Math.min(columns, canvases.length));
  const rowsPerSheet = Math.max(1, Math.floor((MAX_SHEET_HEIGHT - SHEET_GAP) / (cellH + SHEET_GAP)));
  const sheets = [];
  for (let start = 0; start < canvases.length; start += cols * rowsPerSheet) {
    const chunk = canvases.slice(start, start + cols * rowsPerSheet);
    const sheet = document.createElement('canvas');
    sheet.width = cols * (cellW + SHEET_GAP) + SHEET_GAP;
    sheet.height = Math.ceil(chunk.length / cols) * (cellH + SHEET_GAP) + SHEET_GAP;
    const ctx = sheet.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    ctx.strokeStyle = '#999999';
    chunk.forEach((canvas, i) => {
      const x = SHEET_GAP + (i % cols) * (cellW + SHEET_GAP);
      const y = SHEET_GAP + Math.floor(i / cols) * (cellH + SHEET_GAP);
      ctx.drawImage(canvas, x, y);
      ctx.strokeRect(x - 0.5, y - 0.5, canvas.width + 1, canvas.height + 1);
    });
    sheets.push(sheet);
  }
  return sheets;
}

const recordSummary = (record) => Object.values(record).filter((v) => v !== '' && v != null).slice(0, 3).join(' · ');

/** Keeps the first running series context per record index when copies > 1 exist. */
export function firstContextByIndex(numberedItems) {
  const contexts = new Map();
  for (const item of numberedItems) {
    const key = item.index ?? null;
    if (!contexts.has(key)) contexts.set(key, item.context);
  }
  return contexts;
}

export function createBatchPanel({ host, toolbarHost, store, onOpenRecord, onPrint }) {
  let mode = 'sim';
  let columns = 3;
  let csv = null;
  let dirty = true;
  let visible = false;
  let singleSelected = true;
  let singleCopies = 1;
  let searchQuery = '';
  let filterMode = 'all';
  let observer = null;
  let refreshTimer = null;

  const fileInput = h('input', {
    type: 'file', accept: '.csv,.tsv,.txt,.json', hidden: true,
    onchange: async (e) => {
      const [file] = e.target.files;
      e.target.value = '';
      if (file) importText(await file.text(), file.name);
    },
  });
  const pasteArea = h('textarea', {
    rows: 3, spellcheck: false, placeholder: 'CSV/TSV (z. B. aus Excel) oder JSON-Array hier einfügen …', 'aria-label': 'Daten einfügen',
  });
  const mappingHost = h('div', { class: 'mapping', hidden: true });
  const importBox = h('div', { class: 'import' },
    h('div', { class: 'buttons' },
      h('button', { type: 'button', onclick: () => fileInput.click() }, 'Daten importieren (CSV/TSV/JSON) …'),
      h('button', { type: 'button', onclick: () => { if (pasteArea.value.trim()) importText(pasteArea.value, 'Zwischenablage'); } }, 'Eingefügtes übernehmen'),
      h('button', {
        type: 'button',
        onclick: () => {
          const previous = structuredClone(store.state.records);
          csv = null;
          renderMapping();
          store.setRecords([]);
          if (previous.length) {
            toast(
              `${previous.length} Datensätze entfernt`,
              'info',
              {
                label: 'Rückgängig',
                onClick: () => {
                  store.setRecords(previous);
                  toast(`${previous.length} Datensätze wiederhergestellt`);
                },
              },
            );
          }
        },
      }, 'Datensätze leeren'),
      fileInput,
    ),
    pasteArea,
  );
  const setupWrap = h('div', { class: 'batch-setup' }, importBox, mappingHost);
  const summary = h('p', { class: 'summary' });
  const grid = h('div', { class: 'sheet-grid' });

  const searchInput = h('input', {
    type: 'search',
    class: 'batch-search',
    placeholder: 'Suche …',
    'aria-label': 'Datensätze durchsuchen',
    oninput: (e) => {
      searchQuery = e.target.value;
      renderGrid();
    },
  });
  const chipDefs = [
    ['all', 'Alle'],
    ['selected', 'Ausgewählt'],
    ['warnings', 'Mit Warnungen'],
  ];
  const filterChips = chipDefs.map(([id, label]) => h('button', {
    type: 'button',
    class: 'filter-chip',
    dataset: { filter: id },
    'aria-pressed': String(filterMode === id),
    onclick: () => {
      filterMode = id;
      for (const chip of filterChips) {
        chip.setAttribute('aria-pressed', String(chip.dataset.filter === filterMode));
      }
      renderGrid();
    },
  }, label));
  const filtersBar = h('div', { class: 'batch-filters' }, searchInput, ...filterChips);

  const toolbar = h('div', { class: 'batch-toolbar toolbar-batch-actions' },
    h('button', { type: 'button', onclick: () => setAll(true) }, 'Alle'),
    h('button', { type: 'button', onclick: () => setAll(false) }, 'Keine'),
    h('label', {}, 'Vorschau ', select([['sim', '1-Bit-Simulation'], ['layout', 'Layout']], mode, (v) => { mode = v; renderGrid(); })),
    h('label', {}, 'PNG-Spalten ', h('input', {
      type: 'number', min: 1, max: 12, value: columns, class: 'narrow',
      onchange: (e) => { columns = Math.max(1, Math.min(12, Math.round(e.target.valueAsNumber) || 3)); e.target.value = columns; },
    })),
    h('button', { type: 'button', onclick: exportPng }, 'PNG exportieren'),
    h('button', { type: 'button', class: 'primary', onclick: () => onPrint(selectedItems()) }, 'Ausgewählte drucken'),
  );

  host.append(
    setupWrap,
    filtersBar,
    summary,
    grid,
  );
  toolbarHost.append(toolbar);

  function importText(text, name) {
    try {
      const trimmed = text.replace(/^\uFEFF/, '').trimStart();
      const isJson = /\.json$/i.test(name)
        || (!/\.(csv|tsv)$/i.test(name) && (trimmed.startsWith('[') || trimmed.startsWith('{')));
      if (isJson) {
        const records = parseJsonRecords(text);
        csv = null;
        renderMapping();
        store.setRecords(records);
        pasteArea.value = '';
        toast(`${records.length} Datensätze aus ${name} übernommen`);
        return;
      }
      const table = parseTable(text, { placeholders: extractFields(store.state.template) });
      if (!table.rows.length) throw new Error('Keine Datenzeilen gefunden');
      csv = { text, name, delimiter: '', table, mapping: autoMap(table, extractFields(store.state.template)) };
      renderMapping();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  function reparse(patch) {
    try {
      const placeholders = extractFields(store.state.template);
      const delimiter = patch.delimiter ?? csv.delimiter;
      const table = parseTable(csv.text, {
        delimiter, placeholders, hasHeader: patch.hasHeader ?? csv.table.hasHeader,
      });
      Object.assign(csv, { delimiter, table, mapping: autoMap(table, placeholders) });
      renderMapping();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  function renderMapping() {
    mappingHost.hidden = !csv;
    setupWrap.classList.toggle('has-mapping', Boolean(csv));
    if (!csv) {
      mappingHost.replaceChildren();
      return;
    }
    const { table, mapping } = csv;
    const columnOptions = [['', '— nicht zuordnen —'], ...table.headers.map((name, i) => [String(i), name])];
    const names = { ',': 'Komma', ';': 'Semikolon', '\t': 'Tabulator' };
    const fields = Object.keys(mapping);

    mappingHost.replaceChildren(
      h('h3', {}, `Spalten-Zuordnung: ${csv.name}`),
      h('div', { class: 'batch-toolbar' },
        h('label', {}, 'Trennzeichen ', select(
          [['', `Automatisch (${names[table.delimiter]})`], ...Object.entries(names)],
          csv.delimiter,
          (v) => reparse({ delimiter: v }),
        )),
        h('label', { class: 'check' }, h('input', {
          type: 'checkbox', checked: table.hasHeader, onchange: (e) => reparse({ hasHeader: e.target.checked }),
        }), 'Erste Zeile ist Kopfzeile'),
      ),
      h('div', { class: 'mapping-fields' },
        fields.length
          ? fields.map((field) => h('label', { class: 'field' }, h('span', {}, `{{${field}}}`), select(
            columnOptions,
            mapping[field] === null ? '' : String(mapping[field]),
            (v) => { mapping[field] = v === '' ? null : Number(v); },
            { dataset: { field } },
          )))
          : h('p', { class: 'help' }, 'Die Vorlage enthält keine Platzhalter; alle Spalten stehen unter ihrem Namen zur Verfügung.'),
      ),
      h('div', { class: 'table-wrap' }, h('table', {},
        h('thead', {}, h('tr', {}, table.headers.map((c) => h('th', {}, c)))),
        h('tbody', {}, table.rows.slice(0, 5).map((row) => h('tr', {}, table.headers.map((_, i) => h('td', {}, row[i] ?? ''))))),
      )),
      h('div', { class: 'buttons' },
        h('button', {
          type: 'button', class: 'primary',
          onclick: () => {
            const records = applyMapping(csv.table, csv.mapping);
            csv = null;
            pasteArea.value = '';
            renderMapping();
            store.setRecords(records);
            toast(`${records.length} Datensätze übernommen`);
          },
        }, `${table.rows.length} Datensätze übernehmen`),
        h('button', { type: 'button', onclick: () => { csv = null; renderMapping(); } }, 'Abbrechen'),
      ),
    );
  }

  /** Selected labels as print/export items. Without data the current label is the only item. */
  function selectedItems() {
    const { records, recordOptions } = store.state;
    if (!records.length) {
      return singleSelected ? [{ data: {}, copies: singleCopies, label: 'Etikett' }] : [];
    }
    return records
      .map((data, i) => ({ data, copies: recordOptions[i].copies, label: `#${i + 1} ${recordSummary(data)}`, index: i }))
      .filter((item) => recordOptions[item.index].selected);
  }

  function setAll(selected) {
    singleSelected = selected;
    store.setAllSelected(selected);
    grid.querySelectorAll('input[type="checkbox"]').forEach((box) => { box.checked = selected; });
    updateSummary();
    invalidate();
  }

  const renderLabel = (data, context) => renderPrintCanvas(store.state.template, data, null, 'top', {
    binarize: mode === 'sim',
    context,
  });

  async function exportPng() {
    const items = selectedItems();
    if (!items.length) {
      toast('Keine Etiketten ausgewählt', 'error');
      return;
    }
    const template = store.state.template;
    await ensureTemplateSvgRasters(template);
    const numberedItems = hasSystemPlaceholders(template) ? createSeriesItems(items) : items;
    if (template.layout?.mode === 'multiple') {
      const packed = packSeries(numberedItems, template.label, template.layout);
      if (packed.errors?.length) {
        toast(packed.errors.join(' '), 'error');
        return;
      }
      const canvases = packed.pages.map((page) => renderCarrierCanvas(template, page, null, 'top', {
        binarize: mode === 'sim',
        guides: template.layout.showGuides,
      }));
      const sheets = composeContactSheets(canvases, columns);
      for (const [i, sheet] of sheets.entries()) {
        const blob = await new Promise((resolve) => sheet.toBlob(resolve, 'image/png'));
        if (!blob) {
          toast('PNG konnte nicht erzeugt werden', 'error');
          return;
        }
        downloadBlob(blob, sheets.length > 1 ? `traeger-${i + 1}.png` : 'traeger.png');
      }
      toast(`${packed.pages.length} Trägerflächen exportiert`);
      return;
    }
    const contexts = firstContextByIndex(numberedItems);
    const sheets = composeContactSheets(items.map((item) => renderLabel(
      item.data, contexts.get(item.index ?? null),
    )), columns);
    for (const [i, sheet] of sheets.entries()) {
      const blob = await new Promise((resolve) => sheet.toBlob(resolve, 'image/png'));
      if (!blob) {
        toast('PNG konnte nicht erzeugt werden', 'error');
        return;
      }
      downloadBlob(blob, sheets.length > 1 ? `etiketten-${i + 1}.png` : 'etiketten.png');
    }
    toast(`${items.length} Etiketten exportiert`);
  }

  let warningCount = 0;
  let visibleCount = 0;
  const isFiltered = () => searchQuery.trim() !== '' || filterMode !== 'all';
  function updateSummary() {
    const total = store.state.records.length;
    const template = store.state.template;
    const filterSuffix = isFiltered() ? ` · ${visibleCount} angezeigt` : '';
    if (template.layout?.mode === 'multiple') {
      const packed = packSeries(selectedItems(), template.label, template.layout);
      const smallCount = packed.pages?.reduce((sum, page) => sum + page.slots.filter((slot) => slot.item).length, 0) ?? 0;
      const pageCount = packed.pages?.length ?? 0;
      summary.textContent = packed.errors?.length
        ? packed.errors.join(' · ')
        : `${smallCount} kleine Etiketten · ${pageCount} Trägerflächen${pageCount ? ` (${packed.pages.map((page) => page.slots.filter((slot) => slot.item).length).join(' + ')})` : ''} · ${warningCount} mit Warnungen${filterSuffix}`;
      return;
    }
    summary.textContent = total
      ? `${total} Datensätze · ${selectedItems().length} ausgewählt · ${warningCount} mit Warnungen${filterSuffix}`
      : `Keine Datensätze – Vorschau des aktuellen Etiketts · ${warningCount ? 'mit Warnungen' : 'ohne Warnungen'}${filterSuffix}`;
  }

  function card(data, index, scene, context) {
    const options = index === null ? { selected: singleSelected, copies: singleCopies } : store.state.recordOptions[index];
    const set = (patch) => {
      if (index === null) {
        singleSelected = patch.selected ?? singleSelected;
        singleCopies = patch.copies ?? singleCopies;
      } else {
        store.setRecordOption(index, patch);
      }
      updateSummary();
      invalidate();
    };
    const preview = h('button', {
      type: 'button', class: 'preview', title: 'Im Editor öffnen', onclick: () => onOpenRecord(index ?? 0),
    });
    preview.render = () => preview.replaceChildren(renderLabel(data, context));
    // Placeholder with the label's aspect ratio until the card scrolls into view.
    preview.style.aspectRatio = `${scene.widthPx} / ${scene.heightPx}`;

    return h('div', { class: 'card' },
      h('div', { class: 'card-head' },
        h('label', { class: 'check' },
          h('input', { type: 'checkbox', checked: options.selected, onchange: (e) => set({ selected: e.target.checked }) }),
          index === null ? 'Etikett' : `#${index + 1}`),
        h('label', {}, '× ', h('input', {
          type: 'number', min: 1, max: 999, value: options.copies, class: 'narrow', title: 'Kopien',
          onchange: (e) => {
            const copies = Math.max(1, Math.min(999, Math.round(e.target.valueAsNumber) || 1));
            e.target.value = copies;
            set({ copies });
          },
        })),
      ),
      preview,
      h('div', { class: 'badges' }, scene.warnings.map((key) => h('button', {
        type: 'button',
        class: `badge badge-${key}`,
        title: key === 'missingFields' ? scene.missingFields.join(', ') : WARNING_LABELS[key],
        'aria-label': `Betroffene Elemente für „${WARNING_LABELS[key]}“ im Entwurf auswählen`,
        onclick: () => onOpenRecord(index ?? 0, warningElementIds(scene, key)),
      }, key === 'missingFields' ? `${WARNING_LABELS[key]}: ${scene.missingFields.join(', ')}` : WARNING_LABELS[key]))),
    );
  }

  function carrierCard(template, page) {
    const preview = h('button', { type: 'button', class: 'preview', title: `Trägerfläche ${page.carrierIndex}` });
    preview.render = () => preview.replaceChildren(renderCarrierCanvas(template, page, null, 'top', {
      binarize: mode === 'sim',
      guides: template.layout.showGuides,
    }));
    preview.style.aspectRatio = `${template.layout.carrierWidthMm} / ${template.layout.carrierHeightMm}`;
    const used = page.slots.filter((slot) => slot.item);
    const warningBadges = used.flatMap((slot) => {
      const scene = buildScene(template, slot.item.data, undefined, slot.item.context);
      const recordLabel = slot.item.index == null ? slot.item.label : `#${slot.item.index + 1}`;
      return scene.warnings.map((key) => h('button', {
        type: 'button',
        class: `badge badge-${key}`,
        title: key === 'missingFields' ? scene.missingFields.join(', ') : WARNING_LABELS[key],
        'aria-label': `${recordLabel}: betroffene Elemente für „${WARNING_LABELS[key]}“ im Entwurf auswählen`,
        onclick: () => onOpenRecord(slot.item.index ?? 0, warningElementIds(scene, key)),
      }, `${recordLabel}: ${key === 'missingFields' ? `${WARNING_LABELS[key]}: ${scene.missingFields.join(', ')}` : WARNING_LABELS[key]}`));
    });
    return h('div', { class: 'card' },
      h('div', { class: 'card-head' },
        h('strong', {}, `Trägerfläche ${page.carrierIndex}`),
        h('span', {}, `${used.length}/${page.slots.length} Plätze`),
      ),
      preview,
      h('div', { class: 'badges' },
        h('span', { class: 'badge', title: used.map((slot) => slot.item.label).join(', ') }, used.map((slot) => slot.item.label).join(' · ') || 'leer'),
        warningBadges,
      ),
    );
  }

  function renderGrid() {
    dirty = false;
    observer?.disconnect();
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.render();
        observer.unobserve(entry.target);
      }
    }, { root: null, rootMargin: '200px' });

    const { records, recordOptions, template } = store.state;
    const items = selectedItems();
    const numberedItems = hasSystemPlaceholders(template) ? createSeriesItems(items) : items;
    const query = searchQuery.trim().toLowerCase();
    if (template.layout?.mode === 'multiple') {
      const packed = packSeries(numberedItems, template.label, template.layout);
      warningCount = 0;
      const pagesToShow = [];
      if (packed.pages) {
        for (const page of packed.pages) {
          let pageHasWarning = false;
          for (const slot of page.slots) {
            if (!slot.item) continue;
            const scene = buildScene(template, slot.item.data, undefined, slot.item.context);
            if (scene.warnings.length) {
              warningCount += 1;
              pageHasWarning = true;
            }
          }
          if (filterMode === 'warnings' && !pageHasWarning) continue;
          if (query) {
            const pageText = [
              `trägerfläche ${page.carrierIndex}`,
              ...page.slots.filter((slot) => slot.item).map((slot) => slot.item.label),
            ].join(' ').toLowerCase();
            if (!pageText.includes(query)) continue;
          }
          pagesToShow.push(page);
        }
      }
      visibleCount = pagesToShow.length;
      const cards = pagesToShow.map((page) => carrierCard(template, page));
      if (cards.length) grid.replaceChildren(...cards);
      else if (packed.errors?.length) grid.replaceChildren(h('p', { class: 'warning' }, packed.errors.join(' ')));
      else grid.replaceChildren(h('p', { class: 'empty-hint' }, 'Keine Trägerflächen entsprechen dem aktuellen Filter.'));
      if (cards.length && packed.errors?.length) grid.append(h('p', { class: 'warning' }, packed.errors.join(' ')));
      grid.querySelectorAll('.preview').forEach((p) => observer.observe(p));
      updateSummary();
      return;
    }
    const list = records.length ? records.map((r, i) => [r, i]) : [[{}, null]];
    const contextByIndex = firstContextByIndex(numberedItems);
    warningCount = 0;
    const cards = [];
    for (const [data, index] of list) {
      const context = contextByIndex.get(index);
      const scene = buildScene(store.state.template, data, undefined, context);
      const hasWarnings = scene.warnings.length > 0;
      if (hasWarnings) warningCount += 1;
      const isSelected = index === null ? singleSelected : Boolean(recordOptions[index]?.selected);
      if (filterMode === 'selected' && !isSelected) continue;
      if (filterMode === 'warnings' && !hasWarnings) continue;
      if (query) {
        const hay = `${index === null ? 'etikett' : `#${index + 1}`} ${Object.values(data).filter((v) => v != null).join(' ')}`.toLowerCase();
        if (!hay.includes(query)) continue;
      }
      cards.push(card(data, index, scene, context));
    }
    visibleCount = cards.length;
    if (cards.length) grid.replaceChildren(...cards);
    else grid.replaceChildren(h('p', { class: 'empty-hint' }, 'Keine Datensätze entsprechen dem aktuellen Filter.'));
    grid.querySelectorAll('.preview').forEach((p) => observer.observe(p));
    updateSummary();
  }

  onSvgRasterReady(() => {
    if (visible && (store.state.template.elements ?? []).some((el) => el.type === 'svg')) {
      invalidate();
    }
  });

  return {
    selectedItems,
    importText,
    setVisible(value) {
      visible = value;
      if (visible && dirty) renderGrid();
    },
    invalidate() {
      dirty = true;
      clearTimeout(refreshTimer);
      // Debounced: typing in the inspector must not rebuild hundreds of cards per keystroke.
      if (visible) refreshTimer = setTimeout(renderGrid, 150);
    },
  };
}
