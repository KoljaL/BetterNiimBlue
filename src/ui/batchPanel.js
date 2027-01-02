/** Data import (JSON/CSV/TSV), column mapping, contact sheet and PNG export. */
import { parseTable, autoMap, applyMapping } from '../data/csvImport.js';
import { createSeriesItems, extractFields, hasSystemPlaceholders, parseJsonRecords } from '../data/merge.js';
import { t } from '../i18n/index.js';
import { renderPrintCanvas, renderCarrierCanvas } from '../render/printCanvas.js';
import { buildScene, warningElementIds, getWarningLabel } from '../render/scene.js';
import { ensureTemplateSvgRasters, onSvgRasterReady } from '../render/svgRaster.js';
import { packSeries } from '../model/layout.js';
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
    rows: 3,
    spellcheck: false,
    placeholder: t('batch.pastePlaceholder'),
    'aria-label': t('batch.pasteAria'),
    dataset: { tooltipKey: 'dynamic.batchTextarea' },
  });
  const importBtn = h('button', {
    type: 'button',
    dataset: { tooltipKey: 'actions.batch-import-file' },
    onclick: () => fileInput.click(),
  }, t('batch.importBtn'));
  const applyPasteBtn = h('button', {
    type: 'button',
    dataset: { tooltipKey: 'actions.batch-apply-paste' },
    onclick: () => { if (pasteArea.value.trim()) importText(pasteArea.value, t('batch.clipboardSource')); },
  }, t('batch.applyPasteBtn'));
  const clearBtn = h('button', {
    type: 'button',
    dataset: { tooltipKey: 'actions.batch-clear' },
    onclick: () => {
      const previous = structuredClone(store.state.records);
      csv = null;
      renderMapping();
      store.setRecords([]);
      if (previous.length) {
        toast(
          t('batch.removedToast', { count: previous.length }),
          'info',
          {
            label: t('common.undo'),
            onClick: () => {
              store.setRecords(previous);
              toast(t('batch.restoredToast', { count: previous.length }));
            },
          },
        );
      }
    },
  }, t('batch.clearBtn'));
  const mappingHost = h('div', { class: 'mapping', hidden: true });
  const importBox = h('div', { class: 'import' },
    h('div', { class: 'buttons' }, importBtn, applyPasteBtn, clearBtn, fileInput),
    pasteArea,
  );
  const setupWrap = h('div', { class: 'batch-setup' }, importBox, mappingHost);
  const summary = h('p', { class: 'summary' });
  const grid = h('div', { class: 'sheet-grid' });

  const searchInput = h('input', {
    type: 'search',
    class: 'batch-search',
    placeholder: t('batch.searchPlaceholder'),
    'aria-label': t('batch.searchAria'),
    dataset: { tooltipKey: 'controls.batchSearch' },
    oninput: (e) => {
      searchQuery = e.target.value;
      renderGrid();
    },
  });
  const chipIds = ['all', 'selected', 'warnings'];
  const filterChips = chipIds.map((id) => h('button', {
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
  }, t(`batch.filters.${id}`)));
  const filtersBar = h('div', { class: 'batch-filters' }, searchInput, ...filterChips);

  const selectAllBtn = h('button', {
    type: 'button',
    dataset: { tooltipKey: 'actions.batch-select-all' },
    onclick: () => setAll(true),
  }, t('batch.selectAll'));
  const selectNoneBtn = h('button', {
    type: 'button',
    dataset: { tooltipKey: 'actions.batch-select-none' },
    onclick: () => setAll(false),
  }, t('batch.selectNone'));
  const previewLabelText = h('span', {}, `${t('batch.previewLabel')} `);
  const previewSelect = select(
    [['sim', t('batch.previewSim')], ['layout', t('batch.previewLayout')]],
    mode,
    (v) => { mode = v; renderGrid(); },
    { dataset: { tooltipKey: 'actions.batch-preview-mode' } },
  );
  const pngColumnsText = h('span', {}, `${t('batch.pngColumnsLabel')} `);
  const pngColumnsInput = h('input', {
    type: 'number',
    min: 1,
    max: 12,
    value: columns,
    class: 'narrow',
    dataset: { tooltipKey: 'actions.batch-png-columns' },
    onchange: (e) => {
      columns = Math.max(1, Math.min(12, Math.round(e.target.valueAsNumber) || 3));
      e.target.value = columns;
    },
  });
  const exportPngBtn = h('button', {
    type: 'button',
    dataset: { tooltipKey: 'actions.batch-export-png' },
    onclick: exportPng,
  }, t('batch.exportPng'));
  const printSelectedBtn = h('button', {
    type: 'button',
    class: 'primary',
    dataset: { tooltipKey: 'actions.batch-print-selected' },
    onclick: () => onPrint(selectedItems()),
  }, t('batch.printSelected'));

  const toolbar = h('div', { class: 'batch-toolbar toolbar-batch-actions' },
    selectAllBtn,
    selectNoneBtn,
    h('label', {}, previewLabelText, previewSelect),
    h('label', {}, pngColumnsText, pngColumnsInput),
    exportPngBtn,
    printSelectedBtn,
  );

  host.append(setupWrap, filtersBar, summary, grid);
  toolbarHost.append(toolbar);

  function applyStaticLabels() {
    pasteArea.placeholder = t('batch.pastePlaceholder');
    pasteArea.setAttribute('aria-label', t('batch.pasteAria'));
    importBtn.textContent = t('batch.importBtn');
    applyPasteBtn.textContent = t('batch.applyPasteBtn');
    clearBtn.textContent = t('batch.clearBtn');
    searchInput.placeholder = t('batch.searchPlaceholder');
    searchInput.setAttribute('aria-label', t('batch.searchAria'));
    for (const chip of filterChips) {
      chip.textContent = t(`batch.filters.${chip.dataset.filter}`);
    }
    selectAllBtn.textContent = t('batch.selectAll');
    selectNoneBtn.textContent = t('batch.selectNone');
    previewLabelText.textContent = `${t('batch.previewLabel')} `;
    for (const opt of previewSelect.options) {
      opt.textContent = opt.value === 'sim' ? t('batch.previewSim') : t('batch.previewLayout');
    }
    pngColumnsText.textContent = `${t('batch.pngColumnsLabel')} `;
    exportPngBtn.textContent = t('batch.exportPng');
    printSelectedBtn.textContent = t('batch.printSelected');
  }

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
        toast(t('batch.importedToast', { count: records.length, name }));
        return;
      }
      const table = parseTable(text, { placeholders: extractFields(store.state.template) });
      if (!table.rows.length) throw new Error(t('batch.noRowsError'));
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

  function delimiterName(d) {
    if (d === ',') return t('batch.delimiters.comma');
    if (d === ';') return t('batch.delimiters.semicolon');
    return t('batch.delimiters.tab');
  }

  function renderMapping() {
    mappingHost.hidden = !csv;
    setupWrap.classList.toggle('has-mapping', Boolean(csv));
    if (!csv) {
      mappingHost.replaceChildren();
      return;
    }
    const { table, mapping } = csv;
    const columnOptions = [['', t('batch.unmapped')], ...table.headers.map((name, i) => [String(i), name])];
    const delimOptions = [
      ['', t('batch.delimiterAuto', { name: delimiterName(table.delimiter) })],
      [',', delimiterName(',')],
      [';', delimiterName(';')],
      ['\t', delimiterName('\t')],
    ];
    const fields = Object.keys(mapping);

    mappingHost.replaceChildren(
      h('h3', {}, t('batch.mappingHeading', { name: csv.name })),
      h('div', { class: 'batch-toolbar' },
        h('label', {}, `${t('batch.delimiterLabel')} `, select(
          delimOptions,
          csv.delimiter,
          (v) => reparse({ delimiter: v }),
          { dataset: { tooltipKey: 'actions.batch-delimiter' } },
        )),
        h('label', { class: 'check' }, h('input', {
          type: 'checkbox',
          checked: table.hasHeader,
          dataset: { tooltipKey: 'actions.batch-has-header' },
          onchange: (e) => reparse({ hasHeader: e.target.checked }),
        }), t('batch.hasHeaderLabel')),
      ),
      h('div', { class: 'mapping-fields' },
        fields.length
          ? fields.map((field) => h('label', { class: 'field' }, h('span', {}, `{{${field}}}`), select(
            columnOptions,
            mapping[field] === null ? '' : String(mapping[field]),
            (v) => { mapping[field] = v === '' ? null : Number(v); },
            { dataset: { field, tooltipKey: 'dynamic.mapping' } },
          )))
          : h('p', { class: 'help' }, t('batch.noPlaceholdersHelp')),
      ),
      h('div', { class: 'table-wrap' }, h('table', {},
        h('thead', {}, h('tr', {}, table.headers.map((c) => h('th', {}, c)))),
        h('tbody', {}, table.rows.slice(0, 5).map((row) => h('tr', {}, table.headers.map((_, i) => h('td', {}, row[i] ?? ''))))),
      )),
      h('div', { class: 'buttons' },
        h('button', {
          type: 'button',
          class: 'primary',
          dataset: { tooltipKey: 'actions.batch-apply-mapping' },
          onclick: () => {
            const records = applyMapping(csv.table, csv.mapping);
            csv = null;
            pasteArea.value = '';
            renderMapping();
            store.setRecords(records);
            toast(t('batch.appliedToast', { count: records.length }));
          },
        }, t('batch.applyMappingBtn', { count: table.rows.length })),
        h('button', {
          type: 'button',
          dataset: { tooltipKey: 'actions.batch-cancel-mapping' },
          onclick: () => { csv = null; renderMapping(); },
        }, t('batch.cancelMappingBtn')),
      ),
    );
  }

  /** Selected labels as print/export items. Without data the current label is the only item. */
  function selectedItems() {
    const { records, recordOptions } = store.state;
    if (!records.length) {
      return singleSelected ? [{ data: {}, copies: singleCopies, label: t('common.label') }] : [];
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

  const renderLabel = (data, context, template = store.state.template, binarize = mode === 'sim') => renderPrintCanvas(template, data, null, 'top', {
    binarize,
    context,
  });

  async function exportPng() {
    const rawItems = selectedItems();
    if (!rawItems.length) {
      toast(t('batch.noneSelectedError'), 'error');
      return;
    }
    const template = structuredClone(store.state.template);
    const items = structuredClone(rawItems);
    const binarize = mode === 'sim';
    const exportColumns = columns;
    try {
      await ensureTemplateSvgRasters(template);
    } catch (e) {
      toast(e?.message ?? String(e), 'error');
      return;
    }
    const numberedItems = hasSystemPlaceholders(template) ? createSeriesItems(items) : items;
    if (template.layout?.mode === 'multiple') {
      const packed = packSeries(numberedItems, template.label, template.layout);
      if (packed.errors?.length) {
        toast(packed.errors.join(' '), 'error');
        return;
      }
      const canvases = packed.pages.map((page) => renderCarrierCanvas(template, page, null, 'top', {
        binarize,
        guides: template.layout.showGuides,
      }));
      const sheets = composeContactSheets(canvases, exportColumns);
      for (const [i, sheet] of sheets.entries()) {
        const blob = await new Promise((resolve) => sheet.toBlob(resolve, 'image/png'));
        if (!blob) {
          toast(t('batch.pngError'), 'error');
          return;
        }
        downloadBlob(blob, sheets.length > 1 ? `traeger-${i + 1}.png` : 'traeger.png');
      }
      toast(t('batch.exportedCarriersToast', { count: packed.pages.length }));
      return;
    }
    const contexts = firstContextByIndex(numberedItems);
    const sheets = composeContactSheets(items.map((item) => renderLabel(
      item.data, contexts.get(item.index ?? null), template, binarize,
    )), exportColumns);
    for (const [i, sheet] of sheets.entries()) {
      const blob = await new Promise((resolve) => sheet.toBlob(resolve, 'image/png'));
      if (!blob) {
        toast(t('batch.pngError'), 'error');
        return;
      }
      downloadBlob(blob, sheets.length > 1 ? `etiketten-${i + 1}.png` : 'etiketten.png');
    }
    toast(t('batch.exportedLabelsToast', { count: items.length }));
  }

  let warningCount = 0;
  let visibleCount = 0;
  const isFiltered = () => searchQuery.trim() !== '' || filterMode !== 'all';
  function updateSummary() {
    const total = store.state.records.length;
    const template = store.state.template;
    const filterSuffix = isFiltered() ? t('batch.summaryFiltered', { count: visibleCount }) : '';
    if (template.layout?.mode === 'multiple') {
      const packed = packSeries(selectedItems(), template.label, template.layout);
      const smallCount = packed.pages?.reduce((sum, page) => sum + page.slots.filter((slot) => slot.item).length, 0) ?? 0;
      const pageCount = packed.pages?.length ?? 0;
      const detail = pageCount ? ` (${packed.pages.map((page) => page.slots.filter((slot) => slot.item).length).join(' + ')})` : '';
      summary.textContent = packed.errors?.length
        ? packed.errors.join(' · ')
        : t('batch.summaryMultiple', {
          small: smallCount,
          pages: pageCount,
          detail,
          warnings: warningCount,
          filtered: filterSuffix,
        });
      return;
    }
    summary.textContent = total
      ? t('batch.summaryRecords', {
        total,
        selected: selectedItems().length,
        warnings: warningCount,
        filtered: filterSuffix,
      })
      : t('batch.summaryEmpty', {
        warnings: warningCount ? t('batch.summaryWithWarnings') : t('batch.summaryWithoutWarnings'),
        filtered: filterSuffix,
      });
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
      type: 'button',
      class: 'preview',
      dataset: { tooltipKey: 'dynamic.previewCard' },
      title: t('batch.openEditorTitle'),
      onclick: () => onOpenRecord(index ?? 0),
    });
    preview.render = () => preview.replaceChildren(renderLabel(data, context));
    preview.style.aspectRatio = `${scene.widthPx} / ${scene.heightPx}`;

    return h('div', { class: 'card' },
      h('div', { class: 'card-head' },
        h('label', { class: 'check' },
          h('input', {
            type: 'checkbox',
            checked: options.selected,
            dataset: { tooltipKey: 'dynamic.cardCheckbox' },
            onchange: (e) => set({ selected: e.target.checked }),
          }),
          index === null ? t('common.label') : `#${index + 1}`),
        h('label', {}, '× ', h('input', {
          type: 'number',
          min: 1,
          max: 999,
          value: options.copies,
          class: 'narrow',
          dataset: { tooltipKey: 'dynamic.cardCopies' },
          title: t('batch.copiesTitle'),
          onchange: (e) => {
            const copies = Math.max(1, Math.min(999, Math.round(e.target.valueAsNumber) || 1));
            e.target.value = copies;
            set({ copies });
          },
        })),
      ),
      preview,
      h('div', { class: 'badges' }, scene.warnings.map((key) => {
        const label = getWarningLabel(key);
        return h('button', {
          type: 'button',
          class: `badge badge-${key}`,
          title: key === 'missingFields' ? scene.missingFields.join(', ') : label,
          'aria-label': t('batch.warningSelectAria', { label }),
          onclick: () => onOpenRecord(index ?? 0, warningElementIds(scene, key)),
        }, key === 'missingFields' ? `${label}: ${scene.missingFields.join(', ')}` : label);
      })),
    );
  }

  function carrierCard(template, page) {
    const carrierTitle = t('batch.carrierLabel', { index: page.carrierIndex });
    const preview = h('button', {
      type: 'button',
      class: 'preview',
      dataset: { tooltipKey: 'dynamic.previewCard' },
      title: carrierTitle,
    });
    preview.render = () => preview.replaceChildren(renderCarrierCanvas(template, page, null, 'top', {
      binarize: mode === 'sim',
      guides: template.layout.showGuides,
    }));
    preview.style.aspectRatio = `${template.layout.carrierWidthMm} / ${template.layout.carrierHeightMm}`;
    const used = page.slots.filter((slot) => slot.item);
    const warningBadges = used.flatMap((slot) => {
      const scene = buildScene(template, slot.item.data, undefined, slot.item.context);
      const recordLabel = slot.item.index == null ? slot.item.label : `#${slot.item.index + 1}`;
      return scene.warnings.map((key) => {
        const label = getWarningLabel(key);
        return h('button', {
          type: 'button',
          class: `badge badge-${key}`,
          title: key === 'missingFields' ? scene.missingFields.join(', ') : label,
          'aria-label': t('batch.carrierWarningSelectAria', { record: recordLabel, label }),
          onclick: () => onOpenRecord(slot.item.index ?? 0, warningElementIds(scene, key)),
        }, `${recordLabel}: ${key === 'missingFields' ? `${label}: ${scene.missingFields.join(', ')}` : label}`);
      });
    });
    return h('div', { class: 'card' },
      h('div', { class: 'card-head' },
        h('strong', {}, carrierTitle),
        h('span', {}, t('batch.carrierSlots', { used: used.length, total: page.slots.length })),
      ),
      preview,
      h('div', { class: 'badges' },
        h('span', { class: 'badge', title: used.map((slot) => slot.item.label).join(', ') }, used.map((slot) => slot.item.label).join(' · ') || t('batch.emptySlot')),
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
              t('batch.carrierSearchPrefix', { index: page.carrierIndex }),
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
      else grid.replaceChildren(h('p', { class: 'empty-hint' }, t('batch.emptyCarriers')));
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
        const hay = `${index === null ? t('common.label') : `#${index + 1}`} ${Object.values(data).filter((v) => v != null).join(' ')}`.toLowerCase();
        if (!hay.includes(query)) continue;
      }
      cards.push(card(data, index, scene, context));
    }
    visibleCount = cards.length;
    if (cards.length) grid.replaceChildren(...cards);
    else grid.replaceChildren(h('p', { class: 'empty-hint' }, t('batch.emptyRecords')));
    grid.querySelectorAll('.preview').forEach((p) => observer.observe(p));
    updateSummary();
  }

  onSvgRasterReady(() => {
    if (visible && (store.state.template.elements ?? []).some((el) => el.type === 'svg')) {
      invalidate();
    }
  });

  function invalidate() {
    dirty = true;
    clearTimeout(refreshTimer);
    // Debounced: typing in the inspector must not rebuild hundreds of cards per keystroke.
    if (visible) refreshTimer = setTimeout(renderGrid, 150);
  }

  return {
    selectedItems,
    importText,
    setVisible(value) {
      visible = value;
      if (visible && dirty) renderGrid();
    },
    invalidate,
    refreshLocale() {
      applyStaticLabels();
      if (csv) renderMapping();
      if (visible) renderGrid();
      else {
        dirty = true;
        updateSummary();
      }
    },
  };
}
