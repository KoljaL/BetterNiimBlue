/** Property sidebars: Element tab for the selection, Etikett tab for label size and carrier layout. */
import { FONT_FAMILIES, PRESETS } from '../model/schema.js';
import { extractFields, placeholderOptions } from '../data/merge.js';
import { roundMm } from '../model/units.js';
import {
  alignElements, centerOnLabel, distributeElements, fitElementsToMargins, makeQrSquare, movableIds, reorderElements,
} from '../state.js';
import { h } from './dom.js';

const TYPE_NAMES = {
  text: 'Text', rect: 'Rechteck', ellipse: 'Ellipse', line: 'Linie', qr: 'QR-Code', barcode: 'Code 128', svg: 'SVG-Grafik',
};
const TYPE_ICONS = { text: 'T', rect: '□', line: '╱', qr: '⊞', barcode: '║', ellipse: '◯', svg: '◈' };

const num = (prop, label, extra = {}) => ({ prop, label, type: 'number', step: 0.1, ...extra });
const choice = (prop, label, options) => ({ prop, label, type: 'select', options });
const check = (prop, label) => ({ prop, label, type: 'checkbox' });

const GEOMETRY = [num('x', 'X (mm)'), num('y', 'Y (mm)'), num('w', 'Breite (mm)', { above: 0 }), num('h', 'Höhe (mm)', { above: 0 })];
const COMMON_FIELDS = [
  {
    prop: 'name', label: 'Name', type: 'text',
    tooltip: 'Legt den lesbaren Namen für die Ebenenliste fest. Bei leerem Namen wird die technische ID angezeigt.',
  },
  {
    ...choice('rotationDeg', 'Drehung', [[0, '0°'], [90, '90°'], [180, '180°'], [270, '270°']]),
    tooltip: 'Dreht das Element im Uhrzeigersinn um den Mittelpunkt seiner Box. Vorschau und Druck verwenden dieselbe Drehung.',
  },
];

const FIELDS = {
  text: [
    ...COMMON_FIELDS,
    { prop: 'value', label: 'Inhalt', type: 'textarea', wide: true },
    ...GEOMETRY,
    {
      ...check('inverted', 'Invertiert (weiß auf schwarz)'),
      tooltip: 'Rendert den Text weiß auf einer schwarzen Fläche; Position und Umbruch des Texts bleiben unverändert.',
    },
    {
      ...num('paddingMm', 'Innenabstand (mm)', { min: 0 }),
      tooltip: 'Erweitert bei invertiertem Text nur die schwarze Fläche, nicht die Textbox oder den Textumbruch.',
    },
    num('fontSizePt', 'Schrift (pt)', { above: 0, step: 0.5 }),
    choice('fontWeight', 'Schnitt', [['normal', 'Normal'], ['bold', 'Fett']]),
    {
      ...choice('fontStyle', 'Stil', [['normal', 'Normal'], ['italic', 'Kursiv']]),
      tooltip: 'Wendet echten kursiven Schriftschnitt an; Messung und Ausgabe verwenden denselben Schriftschnitt.',
    },
    { ...check('underline', 'Unterstrichen'), tooltip: 'Unterstreicht jede sichtbare Textzeile in Vorschau und Druck.' },
    {
      ...choice('textTransform', 'Schreibweise', [['none', 'Keine Umwandlung'], ['uppercase', 'Großbuchstaben'], ['lowercase', 'Kleinbuchstaben']]),
      tooltip: 'Wandelt den aufgelösten Text einschließlich Platzhaltern vor Umbruch und Messung um.',
      wide: true,
    },
    {
      ...num('letterSpacingMm', 'Buchstabenabstand (mm)', { min: 0, max: 5, step: 0.1 }),
      tooltip: 'Vergrößert den Abstand zwischen Zeichen um 0 bis 5 mm; der Abstand wird beim Umbruch und Verkleinern mitgemessen.',
      wide: true,
    },
    { ...choice('fontFamily', 'Schriftart', FONT_FAMILIES.map((f) => [f, f.split(',')[0]])), wide: true },
    choice('align', 'Ausrichtung', [['left', 'Links'], ['center', 'Mitte'], ['right', 'Rechts']]),
    choice('verticalAlign', 'Vertikal', [['top', 'Oben'], ['middle', 'Mitte'], ['bottom', 'Unten']]),
    num('lineHeight', 'Zeilenhöhe', { min: 0.8, step: 0.05 }),
    choice('overflow', 'Überlauf', [['shrink', 'Verkleinern'], ['wrap', 'Umbrechen'], ['clip', 'Abschneiden'], ['warn', 'Warnen']]),
  ],
  rect: [
    ...COMMON_FIELDS,
    ...GEOMETRY,
    num('cornerRadiusMm', 'Eckenradius (mm)', { min: 0 }),
    num('strokeWidthMm', 'Linienbreite (mm)', { min: 0, step: 0.05 }),
    choice('strokeAlign', 'Linienlage', [['inside', 'Innen'], ['center', 'Mittig'], ['outside', 'Außen']]),
    choice('fill', 'Füllung', [['none', 'Keine'], ['black', 'Schwarz'], ['white', 'Weiß']]),
    choice('lineStyle', 'Linienart', [['solid', 'Durchgezogen'], ['dashed', 'Gestrichelt'], ['dotted', 'Gepunktet']]),
  ],
  ellipse: [
    ...COMMON_FIELDS,
    ...GEOMETRY,
    num('strokeWidthMm', 'Linienbreite (mm)', { min: 0, step: 0.05 }),
    choice('strokeAlign', 'Linienlage', [['inside', 'Innen'], ['center', 'Mittig'], ['outside', 'Außen']]),
    choice('fill', 'Füllung', [['none', 'Keine'], ['black', 'Schwarz'], ['white', 'Weiß']]),
    choice('lineStyle', 'Linienart', [['solid', 'Durchgezogen'], ['dashed', 'Gestrichelt'], ['dotted', 'Gepunktet']]),
  ],
  line: [
    ...COMMON_FIELDS,
    num('x1', 'X1 (mm)'), num('y1', 'Y1 (mm)'), num('x2', 'X2 (mm)'), num('y2', 'Y2 (mm)'),
    num('strokeWidthMm', 'Linienbreite (mm)', { above: 0, step: 0.05 }),
    choice('lineStyle', 'Linienart', [['solid', 'Durchgezogen'], ['dashed', 'Gestrichelt'], ['dotted', 'Gepunktet']]),
  ],
  qr: [
    ...COMMON_FIELDS,
    { prop: 'value', label: 'Inhalt', type: 'textarea', wide: true },
    ...GEOMETRY,
    choice('errorCorrection', 'Fehlerkorrektur', [['L', 'L (7 %)'], ['M', 'M (15 %)'], ['Q', 'Q (25 %)'], ['H', 'H (30 %)']]),
    num('quietZoneModules', 'Ruhezone (Module)', { min: 0, step: 1, int: true }),
  ],
  barcode: [
    ...COMMON_FIELDS,
    { prop: 'value', label: 'Inhalt', type: 'textarea', wide: true },
    ...GEOMETRY,
    num('quietZoneModules', 'Ruhezone (Module)', { min: 0, step: 1, int: true }),
    check('showText', 'Klartext anzeigen'),
  ],
  svg: [
    ...COMMON_FIELDS,
    ...GEOMETRY,
    {
      prop: 'threshold',
      label: 'Schwellwert (1–254)',
      type: 'slider',
      min: 1,
      max: 254,
      step: 1,
      int: true,
      wide: true,
      tooltip: 'Bestimmt für diese SVG-Grafik, ab welcher Helligkeit Pixel schwarz gedruckt werden (1–254).',
    },
    {
      ...check('invert', 'Invertiert (weiß auf schwarz)'),
      tooltip: 'Kehrt Schwarz und Weiß der gerasterten SVG-Grafik um.',
    },
  ],
};

const path = (keys) => ({
  get: (o) => keys.reduce((v, k) => v?.[k], o),
  set: (o, v) => { keys.slice(0, -1).reduce((x, k) => x[k], o)[keys.at(-1)] = v; },
});

const LABEL_FIELDS = [
  // Lower bounds are stricter than the file format so half-typed values are not applied.
  { ...num('widthMm', 'Breite (mm)', { min: 5, max: 500 }), ...path(['label', 'widthMm']) },
  { ...num('heightMm', 'Höhe (mm)', { min: 5, max: 500 }), ...path(['label', 'heightMm']) },
  { ...num('cornerRadiusMm', 'Eckenradius (mm)', { min: 0 }), ...path(['label', 'cornerRadiusMm']) },
  { ...num('dpi', 'Auflösung (dpi)', { min: 72, max: 1200, step: 1, int: true }), ...path(['label', 'dpi']) },
  ...['top', 'right', 'bottom', 'left'].map((side) => ({
    ...num(`margin-${side}`, `Rand ${{ top: 'oben', right: 'rechts', bottom: 'unten', left: 'links' }[side]} (mm)`, { min: 0 }),
    ...path(['label', 'marginsMm', side]),
  })),
];

function parseInput(field, input) {
  if (field.type === 'checkbox') return { ok: true, value: input.checked };
  if (field.type === 'select' && field.prop === 'rotationDeg') {
    return { ok: true, value: Number(input.value) };
  }
  if (field.type !== 'number' && field.type !== 'slider') return { ok: true, value: input.value };
  const v = input.valueAsNumber;
  const ok = Number.isFinite(v)
    && (field.above === undefined || v > field.above)
    && (field.min === undefined || v >= field.min)
    && (field.max === undefined || v <= field.max)
    && (!field.int || Number.isInteger(v));
  return { ok, value: v };
}

export function createInspector({ elementHost, labelHost, layoutHost, store, commands }) {
  let elementKey = null;
  let elementBindings = [];
  let labelBindings = [];
  const layersHost = h('div', { class: 'layer-list' });
  const layersSection = h('details', { class: 'panel-section layer-panel' },
    h('summary', {}, 'Ebenen'),
    layersHost);

  function control(field, read, write, undoKey, registry) {
    if (field.type === 'slider') {
      const range = h('input', {
        type: 'range',
        name: `${field.prop}-range`,
        min: String(field.min ?? 0),
        max: String(field.max ?? 100),
        step: String(field.step ?? 1),
        'aria-label': `${field.label} Regler`,
      });
      const numberInput = h('input', {
        type: 'number',
        name: field.prop,
        min: String(field.min ?? 0),
        max: String(field.max ?? 100),
        step: String(field.step ?? 1),
      });
      if (field.tooltip) {
        range.dataset.tooltip = field.tooltip;
        numberInput.dataset.tooltip = field.tooltip;
      }
      const sync = () => {
        const value = read();
        if (document.activeElement !== numberInput) {
          numberInput.value = String(value);
          numberInput.classList.remove('invalid');
        }
        range.value = String(value);
      };
      range.addEventListener('input', () => {
        const value = Number(range.value);
        numberInput.value = String(value);
        numberInput.classList.remove('invalid');
        write(value, undoKey);
      });
      numberInput.addEventListener('input', () => {
        const parsed = parseInput(field, numberInput);
        numberInput.classList.toggle('invalid', !parsed.ok);
        if (!parsed.ok) return;
        range.value = String(parsed.value);
        write(parsed.value, undoKey);
      });
      numberInput.addEventListener('blur', () => {
        store.breakCoalescing();
        numberInput.classList.remove('invalid');
        sync();
      });
      registry.push(sync);
      sync();
      return h('div', { class: `field${field.wide ? ' wide' : ''}` },
        h('span', {}, field.label),
        h('div', { class: 'slider-row' }, range, numberInput));
    }
    let input;
    if (field.type === 'select') {
      input = h('select', {}, field.options.map(([v, l]) => h('option', { value: v }, l)));
    } else if (field.type === 'textarea') {
      input = h('textarea', { rows: 2, spellcheck: false });
    } else {
      input = h('input', {
        type: field.type,
        step: field.type === 'number' ? String(field.step ?? 0.1) : undefined,
        min: field.type === 'number' && field.min !== undefined ? String(field.min) : undefined,
        max: field.type === 'number' && field.max !== undefined ? String(field.max) : undefined,
      });
    }
    input.name = field.prop;
    if (field.tooltip) input.dataset.tooltip = field.tooltip;

    const sync = () => {
      const value = read();
      if (field.type === 'checkbox') input.checked = Boolean(value);
      else if (document.activeElement !== input) {
        // Keep a font from an imported template selectable.
        if (field.type === 'select' && ![...input.options].some((o) => o.value === String(value))) {
          input.append(h('option', { value }, value));
        }
        input.value = field.type === 'number' ? String(roundMm(value, 3)) : value;
        input.classList.remove('invalid');
      }
    };
    const commit = () => {
      const parsed = parseInput(field, input);
      input.classList.toggle('invalid', !parsed.ok);
      if (parsed.ok) write(parsed.value, undoKey);
    };
    input.addEventListener(field.type === 'select' || field.type === 'checkbox' ? 'change' : 'input', commit);
    input.addEventListener('blur', () => {
      store.breakCoalescing();
      input.classList.remove('invalid');
      sync();
    });
    registry.push(sync);
    sync();

    if (field.type === 'checkbox') return h('label', { class: 'check wide' }, input, field.label);
    if (field.type === 'textarea' && field.prop === 'value') {
      input.id = 'element-value-input';
      const chips = h('div', { class: 'placeholder-chips', role: 'group', 'aria-label': 'Platzhalter einfügen' });
      const syncChips = () => {
        const options = placeholderOptions(store.state.records, store.state.template);
        chips.replaceChildren(...options.map((name) => h('button', {
          type: 'button',
          class: 'placeholder-chip',
          'aria-label': `Platzhalter {{${name}}} einfügen`,
          title: `{{${name}}} an der Cursorposition einfügen`,
          onclick: () => {
            const start = input.selectionStart ?? input.value.length;
            const end = input.selectionEnd ?? start;
            const placeholder = `{{${name}}}`;
            input.setRangeText(placeholder, start, end, 'end');
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.focus();
            input.setSelectionRange(start + placeholder.length, start + placeholder.length);
          },
        }, `{{${name}}}`)));
      };
      registry.push(syncChips);
      syncChips();
      return h('div', { class: 'field wide' },
        h('label', { for: input.id }, field.label), input, chips);
    }
    return h('label', { class: `field${field.wide ? ' wide' : ''}` }, h('span', {}, field.label), input);
  }

  const findElement = (id) => store.state.template.elements.find((e) => e.id === id);
  const update = (fn, options) => store.update(fn, options);

  function arrangeButtons(ids) {
    const move = (dir, end) => () => update((t) => reorderElements(t, ids, dir, end));
    return h('div', { class: 'buttons' },
      h('button', { type: 'button', onclick: move(1, true), 'aria-label': 'Ganz nach vorn', title: 'Ganz nach vorn' }, '⤒ Vorn'),
      h('button', { type: 'button', onclick: move(1), 'aria-label': 'Eine Ebene nach vorn', title: 'Eine Ebene nach vorn' }, '↑'),
      h('button', { type: 'button', onclick: move(-1), 'aria-label': 'Eine Ebene nach hinten', title: 'Eine Ebene nach hinten' }, '↓'),
      h('button', { type: 'button', onclick: move(-1, true), 'aria-label': 'Ganz nach hinten', title: 'Ganz nach hinten' }, '⤓ Hinten'),
    );
  }

  function arrangementTools(ids) {
    const buttons = [];
    const makeButton = (label, title, action, needsThree = false) => {
      const button = h('button', {
        type: 'button',
        'aria-label': label,
        title,
        onclick: () => update((t) => action(t, ids)),
      }, label);
      const sync = () => {
        const count = movableIds(store.state.template, ids).length;
        button.disabled = needsThree ? count < 3 : count < 1;
      };
      elementBindings.push(sync);
      sync();
      buttons.push(button);
      return button;
    };
    const align = (mode) => (t, selected) => alignElements(t, selected, mode);
    const center = (axis) => (t, selected) => centerOnLabel(t, selected, axis);
    const distribute = (axis) => (t, selected) => distributeElements(t, selected, axis);
    return h('div', { class: 'arrange-tools' },
      h('div', { class: 'arrange-row' },
        makeButton('← Links', 'Links ausrichten', align('left')),
        makeButton('X-Mitte', 'Horizontal zentrieren', align('centerX')),
        makeButton('Rechts →', 'Rechts ausrichten', align('right')),
        makeButton('↑ Oben', 'Oben ausrichten', align('top')),
        makeButton('Y-Mitte', 'Vertikal zentrieren', align('centerY')),
        makeButton('Unten ↓', 'Unten ausrichten', align('bottom'))),
      h('div', { class: 'arrange-row' },
        makeButton('Etikett: X', 'Auf dem Etikett horizontal zentrieren', center('x')),
        makeButton('Y', 'Auf dem Etikett vertikal zentrieren', center('y')),
        makeButton('Beides', 'Auf dem Etikett horizontal und vertikal zentrieren', center('both')),
        makeButton('Horizontal verteilen', 'Horizontal verteilen', distribute('x'), true),
        makeButton('Vertikal verteilen', 'Vertikal verteilen', distribute('y'), true)));
  }

  function fitButtons(ids) {
    const makeButton = (label, axis) => {
      const button = h('button', {
        type: 'button',
        onclick: () => update((t) => fitElementsToMargins(t, ids, axis)),
      }, label);
      const sync = () => { button.disabled = movableIds(store.state.template, ids).length === 0; };
      elementBindings.push(sync);
      sync();
      return button;
    };
    return h('div', { class: 'buttons' },
      makeButton('Breite füllen', 'x'),
      makeButton('Höhe füllen', 'y'));
  }

  function squareQrButton(id) {
    const button = h('button', {
      type: 'button',
      onclick: () => update((t) => makeQrSquare(t, [id])),
    }, 'Quadratisch machen');
    const sync = () => { button.disabled = movableIds(store.state.template, [id]).length === 0; };
    elementBindings.push(sync);
    sync();
    return button;
  }

  function layerPreview(el) {
    if (el.type === 'svg') return TYPE_NAMES.svg;
    if (el.value === undefined) return TYPE_NAMES[el.type] ?? el.type;
    const value = String(el.value).replace(/\s+/g, ' ').trim();
    return value.length > 32 ? `${value.slice(0, 32)}…` : value;
  }

  function renderLayers() {
    const elements = store.state.template.elements;
    const selected = new Set(store.state.selectedIds);
    const frontToBack = elements.map((el, index) => ({ el, index })).reverse();
    layersHost.replaceChildren(...frontToBack.map(({ el, index }) => {
      const isSelected = selected.has(el.id);
      const idsToMove = isSelected ? [...selected] : [el.id];
      const name = el.name || el.id;
      const typeName = TYPE_NAMES[el.type] ?? el.type;
      const selectButton = h('button', {
        type: 'button',
        class: `layer-main${isSelected ? ' selected' : ''}`,
        'aria-label': `${typeName}: ${name}, ${layerPreview(el)}`,
        'aria-pressed': String(isSelected),
        title: `${typeName}: ${name}`,
        onclick: (event) => {
          if (event.shiftKey || event.ctrlKey || event.metaKey) {
            const next = new Set(store.state.selectedIds);
            if (next.has(el.id)) next.delete(el.id);
            else next.add(el.id);
            store.select([...next]);
          } else {
            store.select([el.id]);
          }
        },
      },
      h('span', { class: 'layer-icon', 'aria-hidden': 'true' }, TYPE_ICONS[el.type] ?? '◯'),
      h('span', { class: 'layer-description' },
        h('span', { class: 'layer-name' }, name),
        h('span', { class: 'layer-preview' }, layerPreview(el))),
      el.groupId && h('span', { class: 'layer-group' }, 'Gruppe'));
      const lockButton = h('button', {
        type: 'button',
        class: 'layer-action',
        'aria-label': el.locked ? `${name} entsperren` : `${name} sperren`,
        title: el.locked ? 'Element entsperren' : 'Element sperren',
        onclick: (event) => {
          event.stopPropagation();
          update((t) => {
            const target = t.elements.find((item) => item.id === el.id);
            if (target) target.locked = !target.locked;
          });
        },
      }, el.locked ? '🔒' : '🔓');
      const reorderButton = (direction, label, disabled) => h('button', {
        type: 'button',
        class: 'layer-action',
        'aria-label': `${name} ${label === '↑' ? 'nach vorne' : 'nach hinten'}`,
        title: `${label === '↑' ? 'Eine Ebene nach vorne' : 'Eine Ebene nach hinten'}`,
        disabled,
        onclick: (event) => {
          event.stopPropagation();
          update((t) => reorderElements(t, idsToMove, direction));
        },
      }, label);
      return h('div', { class: `layer-row${isSelected ? ' selected' : ''}` },
        selectButton,
        lockButton,
        reorderButton(1, '↑', index === elements.length - 1),
        reorderButton(-1, '↓', index === 0));
    }));
  }

  function buildSingle(el) {
    const { id } = el;
    const fields = FIELDS[el.type].map((field) => control(
      field,
      () => findElement(id)?.[field.prop],
      (value, coalesce) => update((t) => {
        t.elements.find((e) => e.id === id)[field.prop] = value;
      }, { coalesce }),
      `${id}:${field.prop}`,
      elementBindings,
    ));
    const lock = control(
      check('locked', 'Gesperrt (kein Verschieben/Skalieren)'),
      () => findElement(id)?.locked,
      (value) => update((t) => { t.elements.find((e) => e.id === id).locked = value; }),
      `${id}:locked`,
      elementBindings,
    );
    return [
      h('h2', {}, TYPE_NAMES[el.type], h('small', {}, ` ${id}`)),
      h('div', { class: 'form' }, fields, lock),
      el.value !== undefined && h('p', { class: 'help' }, 'Platzhalter: {{feldname}} wird durch den Datensatz ersetzt.'),
      el.groupId && h('p', { class: 'help' }, 'Teil einer Gruppe (Alt+Klick wählt einzeln).'),
      h('h3', {}, 'Anordnen'),
      arrangementTools([id]),
      el.type === 'qr' && h('div', { class: 'buttons' }, squareQrButton(id)),
      el.type === 'svg' && h('div', { class: 'buttons' },
        h('button', { type: 'button', onclick: () => commands.importSvg?.() }, 'SVG importieren'),
        h('button', { type: 'button', onclick: () => commands.openSymbols?.() }, 'Symbol einfügen')),
      h('h3', {}, 'Einpassen'),
      fitButtons([id]),
      h('div', { class: 'buttons' },
        h('button', { type: 'button', onclick: () => commands.duplicate() }, 'Duplizieren'),
        el.groupId && h('button', { type: 'button', onclick: () => commands.ungroup() }, 'Gruppierung lösen'),
        h('button', { type: 'button', class: 'danger', onclick: () => commands.remove() }, 'Löschen'),
      ),
    ];
  }

  function buildMulti(ids) {
    const all = () => store.state.template.elements.filter((e) => ids.includes(e.id));
    const lock = control(
      check('locked', 'Alle sperren'),
      () => all().every((e) => e.locked),
      (value) => update((t) => t.elements.filter((e) => ids.includes(e.id)).forEach((e) => { e.locked = value; })),
      'multi:locked',
      elementBindings,
    );
    return [
      h('h2', {}, `${ids.length} Elemente`),
      h('div', { class: 'form' }, lock),
      h('div', { class: 'buttons' },
        h('button', { type: 'button', onclick: () => commands.group() }, 'Gruppieren'),
        h('button', { type: 'button', onclick: () => commands.ungroup() }, 'Gruppierung lösen'),
      ),
      h('h3', {}, 'Anordnen'),
      arrangementTools(ids),
      h('h3', {}, 'Einpassen'),
      fitButtons(ids),
      h('div', { class: 'buttons' },
        h('button', { type: 'button', onclick: () => commands.duplicate() }, 'Duplizieren'),
        h('button', { type: 'button', class: 'danger', onclick: () => commands.remove() }, 'Löschen'),
      ),
    ];
  }

  function buildEmptyElement() {
    return [
      h('h2', {}, 'Element'),
      h('div', { class: 'empty-hint' }, 'Kein Element ausgewählt. Klicke ein Element auf dem Etikett an (Shift+Klick wählt mehrere).'),
      h('div', { class: 'buttons' },
        h('button', { type: 'button', onclick: () => commands.openSymbols?.() }, 'Symbol einfügen'),
        h('button', { type: 'button', onclick: () => commands.importSvg?.() }, 'SVG importieren')),
    ];
  }

  function buildLabelPanel() {
    const labelControl = (field) => control(
      field,
      () => field.get(store.state.template),
      (value, coalesce) => update((t) => field.set(t, value), { coalesce }),
      field.prop,
      labelBindings,
    );
    const presetRow = h('div', { class: 'preset-row' },
      PRESETS.map((preset) => h('button', {
        type: 'button',
        title: `Etikettengröße auf ${preset.name} setzen`,
        onclick: () => update((t) => {
          t.label.widthMm = preset.widthMm;
          t.label.heightMm = preset.heightMm;
        }),
      }, preset.name)),
    );
    const placeholders = h('p', { class: 'help' });
    labelBindings.push(() => {
      const fields = extractFields(store.state.template);
      placeholders.textContent = fields.length ? `Platzhalter: ${fields.map((f) => `{{${f}}}`).join(', ')}` : 'Keine Platzhalter in der Vorlage.';
    });
    labelBindings.at(-1)();

    labelHost.replaceChildren(
      ...[
        h('h2', {}, 'Etikettenformat'),
        presetRow,
        h('div', { class: 'form' }, LABEL_FIELDS.map(labelControl)),
        placeholders,
        layoutHost && h('div', { class: 'panel-section-plain' }, layoutHost),
      ].filter(Boolean),
    );
  }

  buildLabelPanel();

  function render() {
    const ids = store.state.selectedIds;
    const elements = ids.map(findElement).filter(Boolean);
    const nextKey = elements.map((e) => `${e.id}:${e.type}:${e.groupId}`).join('|');
    if (nextKey !== elementKey) {
      elementKey = nextKey;
      elementBindings = [];
      const content = elements.length === 0 ? buildEmptyElement()
        : elements.length === 1 ? buildSingle(elements[0])
          : buildMulti(elements.map((e) => e.id));
      elementHost.replaceChildren(...content.filter(Boolean), layersSection);
    } else {
      elementBindings.forEach((sync) => sync());
    }
    renderLayers();
    labelBindings.forEach((sync) => sync());
  }

  return {
    render,
    focusValue() {
      const input = elementHost.querySelector('textarea[name="value"]');
      input?.focus();
      input?.select();
    },
  };
}
