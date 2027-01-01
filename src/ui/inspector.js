/** Property sidebars: Element tab for the selection, Etikett tab for label size and carrier layout. */
import { FONT_FAMILIES, PRESETS } from '../model/schema.js';
import { extractFields } from '../data/merge.js';
import { roundMm } from '../model/units.js';
import { reorderElements } from '../state.js';
import { h } from './dom.js';

const TYPE_NAMES = { text: 'Text', rect: 'Rechteck', line: 'Linie', qr: 'QR-Code', barcode: 'Code 128' };

const num = (prop, label, extra = {}) => ({ prop, label, type: 'number', step: 0.1, ...extra });
const choice = (prop, label, options) => ({ prop, label, type: 'select', options });
const check = (prop, label) => ({ prop, label, type: 'checkbox' });

const GEOMETRY = [num('x', 'X (mm)'), num('y', 'Y (mm)'), num('w', 'Breite (mm)', { above: 0 }), num('h', 'Höhe (mm)', { above: 0 })];

const FIELDS = {
  text: [
    { prop: 'value', label: 'Inhalt', type: 'textarea', wide: true },
    ...GEOMETRY,
    num('fontSizePt', 'Schrift (pt)', { above: 0, step: 0.5 }),
    choice('fontWeight', 'Schnitt', [['normal', 'Normal'], ['bold', 'Fett']]),
    { ...choice('fontFamily', 'Schriftart', FONT_FAMILIES.map((f) => [f, f.split(',')[0]])), wide: true },
    choice('align', 'Ausrichtung', [['left', 'Links'], ['center', 'Mitte'], ['right', 'Rechts']]),
    choice('verticalAlign', 'Vertikal', [['top', 'Oben'], ['middle', 'Mitte'], ['bottom', 'Unten']]),
    num('lineHeight', 'Zeilenhöhe', { min: 0.8, step: 0.05 }),
    choice('overflow', 'Überlauf', [['shrink', 'Verkleinern'], ['wrap', 'Umbrechen'], ['clip', 'Abschneiden'], ['warn', 'Warnen']]),
  ],
  rect: [
    ...GEOMETRY,
    num('cornerRadiusMm', 'Eckenradius (mm)', { min: 0 }),
    num('strokeWidthMm', 'Linienbreite (mm)', { min: 0, step: 0.05 }),
    choice('strokeAlign', 'Linienlage', [['inside', 'Innen'], ['center', 'Mittig'], ['outside', 'Außen']]),
    choice('fill', 'Füllung', [['none', 'Keine'], ['black', 'Schwarz'], ['white', 'Weiß']]),
  ],
  line: [
    num('x1', 'X1 (mm)'), num('y1', 'Y1 (mm)'), num('x2', 'X2 (mm)'), num('y2', 'Y2 (mm)'),
    num('strokeWidthMm', 'Linienbreite (mm)', { above: 0, step: 0.05 }),
  ],
  qr: [
    { prop: 'value', label: 'Inhalt', type: 'textarea', wide: true },
    ...GEOMETRY,
    choice('errorCorrection', 'Fehlerkorrektur', [['L', 'L (7 %)'], ['M', 'M (15 %)'], ['Q', 'Q (25 %)'], ['H', 'H (30 %)']]),
    num('quietZoneModules', 'Ruhezone (Module)', { min: 0, step: 1, int: true }),
  ],
  barcode: [
    { prop: 'value', label: 'Inhalt', type: 'textarea', wide: true },
    ...GEOMETRY,
    num('quietZoneModules', 'Ruhezone (Module)', { min: 0, step: 1, int: true }),
    check('showText', 'Klartext anzeigen'),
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
  if (field.type !== 'number') return { ok: true, value: input.value };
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

  function control(field, read, write, undoKey, registry) {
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

    const sync = () => {
      const value = read();
      if (field.type === 'checkbox') input.checked = Boolean(value);
      else if (document.activeElement !== input) {
        // Keep a font from an imported template selectable.
        if (field.type === 'select' && ![...input.options].some((o) => o.value === value)) {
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
      arrangeButtons([id]),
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
      arrangeButtons(ids),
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
      elementHost.replaceChildren(...content.filter(Boolean));
    } else {
      elementBindings.forEach((sync) => sync());
    }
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
