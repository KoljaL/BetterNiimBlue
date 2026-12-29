/** Property sidebar for the selection, or label/print settings when nothing is selected. */
import { FONT_FAMILIES } from '../model/schema.js';
import { extractFields } from '../data/merge.js';
import { roundMm } from '../model/units.js';
import { reorderElements } from '../state.js';
import { h, select } from './dom.js';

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

const PRINT_FIELDS = [
  { ...num('density', 'Dichte (1–5)', { min: 1, max: 5, step: 1, int: true }), ...path(['print', 'density']) },
  { ...num('threshold', 'Schwelle (1–254)', { min: 1, max: 254, step: 1, int: true }), ...path(['print', 'threshold']) },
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

export function createInspector({ host, store, commands }) {
  let key = null;
  let bindings = [];

  function control(field, read, write, undoKey) {
    let input;
    if (field.type === 'select') {
      input = h('select', {}, field.options.map(([v, l]) => h('option', { value: v }, l)));
    } else if (field.type === 'textarea') {
      input = h('textarea', { rows: 2, spellcheck: false });
    } else {
      input = h('input', { type: field.type, step: field.type === 'number' ? 'any' : undefined });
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
    bindings.push(sync);
    sync();

    if (field.type === 'checkbox') return h('label', { class: 'check wide' }, input, field.label);
    return h('label', { class: `field${field.wide ? ' wide' : ''}` }, h('span', {}, field.label), input);
  }

  const findElement = (id) => store.state.template.elements.find((e) => e.id === id);
  const update = (fn, options) => store.update(fn, options);

  function arrangeButtons(ids) {
    const move = (dir, end) => () => update((t) => reorderElements(t, ids, dir, end));
    return h('div', { class: 'buttons' },
      h('button', { type: 'button', onclick: move(1, true), title: 'Ganz nach vorn' }, '⤒ Vorn'),
      h('button', { type: 'button', onclick: move(1) }, '↑'),
      h('button', { type: 'button', onclick: move(-1) }, '↓'),
      h('button', { type: 'button', onclick: move(-1, true), title: 'Ganz nach hinten' }, '⤓ Hinten'),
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
    ));
    const lock = control(
      check('locked', 'Gesperrt (kein Verschieben/Skalieren)'),
      () => findElement(id)?.locked,
      (value) => update((t) => { t.elements.find((e) => e.id === id).locked = value; }),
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

  function buildSettings() {
    const settingsControl = (field) => control(
      field,
      () => field.get(store.state.template),
      (value, coalesce) => update((t) => field.set(t, value), { coalesce }),
      field.prop,
    );
    const placeholders = h('p', { class: 'help' });
    bindings.push(() => {
      const fields = extractFields(store.state.template);
      placeholders.textContent = fields.length ? `Platzhalter: ${fields.map((f) => `{{${f}}}`).join(', ')}` : 'Keine Platzhalter in der Vorlage.';
    });
    bindings.at(-1)();
    return [
      h('h2', {}, 'Etikett'),
      h('div', { class: 'form' }, LABEL_FIELDS.map(settingsControl)),
      h('h2', {}, 'Druck'),
      h('div', { class: 'form' }, PRINT_FIELDS.map(settingsControl)),
      placeholders,
      h('p', { class: 'help' }, 'Element anklicken, um seine Eigenschaften zu bearbeiten. Shift+Klick wählt mehrere.'),
    ];
  }

  function render() {
    const ids = store.state.selectedIds;
    const elements = ids.map(findElement).filter(Boolean);
    const nextKey = elements.map((e) => `${e.id}:${e.type}:${e.groupId}`).join('|');
    if (nextKey === key) {
      bindings.forEach((sync) => sync());
      return;
    }
    key = nextKey;
    bindings = [];
    const content = elements.length === 0 ? buildSettings()
      : elements.length === 1 ? buildSingle(elements[0])
        : buildMulti(elements.map((e) => e.id));
    host.replaceChildren(...content.filter(Boolean));
  }

  return {
    render,
    focusValue() {
      const input = host.querySelector('textarea[name="value"]');
      input?.focus();
      input?.select();
    },
  };
}
