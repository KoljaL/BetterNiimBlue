/** Property sidebars: Element tab for the selection, Label tab for label size and carrier layout. */
import { FONT_FAMILIES, PRESETS } from '../model/schema.js';
import { extractFields, placeholderOptions } from '../data/merge.js';
import { roundMm } from '../model/units.js';
import { t } from '../i18n/index.js';
import {
  alignElements, centerOnLabel, distributeElements, fitElementsToMargins, makeQrSquare, movableIds, reorderElements,
} from '../state.js';
import { h } from './dom.js';

const TYPE_ICONS = { text: 'T', rect: '□', line: '╱', qr: '⊞', barcode: '║', ellipse: '◯', svg: '◈' };
const typeName = (type) => t(`inspector.types.${type}`);

const num = (prop, labelKey, extra = {}) => ({ prop, labelKey, type: 'number', step: 0.1, ...extra });
const choice = (prop, labelKey, options) => ({ prop, labelKey, type: 'select', options });
const check = (prop, labelKey) => ({ prop, labelKey, type: 'checkbox' });

const GEOMETRY = [
  num('x', 'inspector.fields.x'),
  num('y', 'inspector.fields.y'),
  num('w', 'inspector.fields.w', { above: 0 }),
  num('h', 'inspector.fields.h', { above: 0 }),
];
const COMMON_FIELDS = [
  { prop: 'name', labelKey: 'inspector.fields.name', type: 'text', tooltipKey: 'fields.name' },
  {
    ...choice('rotationDeg', 'inspector.fields.rotationDeg', [[0, '0°'], [90, '90°'], [180, '180°'], [270, '270°']]),
    tooltipKey: 'fields.rotationDeg',
  },
];

const FIELDS = {
  text: [
    ...COMMON_FIELDS,
    { prop: 'value', labelKey: 'inspector.fields.value', type: 'textarea', wide: true },
    ...GEOMETRY,
    {
      ...choice('textColor', 'inspector.fields.textColor', [
        ['black', 'inspector.fields.colorBlack'],
        ['white', 'inspector.fields.colorWhite'],
      ]),
      tooltipKey: 'fields.textColor',
    },
    {
      ...choice('background', 'inspector.fields.background', [
        ['none', 'inspector.fields.fillNone'],
        ['white', 'inspector.fields.fillWhite'],
        ['black', 'inspector.fields.fillBlack'],
      ]),
      tooltipKey: 'fields.textBackground',
    },
    { ...num('paddingMm', 'inspector.fields.paddingMm', { min: 0 }), tooltipKey: 'fields.paddingMm', wide: true },
    num('fontSizePt', 'inspector.fields.fontSizePt', { above: 0, step: 0.5 }),
    choice('fontWeight', 'inspector.fields.fontWeight', [['normal', 'inspector.fields.fontWeightNormal'], ['bold', 'inspector.fields.fontWeightBold']]),
    {
      ...choice('fontStyle', 'inspector.fields.fontStyle', [['normal', 'inspector.fields.fontStyleNormal'], ['italic', 'inspector.fields.fontStyleItalic']]),
      tooltipKey: 'fields.fontStyle',
    },
    { ...check('underline', 'inspector.fields.underline'), tooltipKey: 'fields.underline' },
    {
      ...choice('textTransform', 'inspector.fields.textTransform', [
        ['none', 'inspector.fields.textTransformNone'],
        ['uppercase', 'inspector.fields.textTransformUpper'],
        ['lowercase', 'inspector.fields.textTransformLower'],
      ]),
      tooltipKey: 'fields.textTransform',
      wide: true,
    },
    {
      ...num('letterSpacingMm', 'inspector.fields.letterSpacingMm', { min: 0, max: 5, step: 0.1 }),
      tooltipKey: 'fields.letterSpacingMm',
      wide: true,
    },
    { ...choice('fontFamily', 'inspector.fields.fontFamily', FONT_FAMILIES.map((f) => [f, f.split(',')[0], true])), wide: true },
    choice('align', 'inspector.fields.align', [
      ['left', 'inspector.fields.alignLeft'],
      ['center', 'inspector.fields.alignCenter'],
      ['right', 'inspector.fields.alignRight'],
    ]),
    choice('verticalAlign', 'inspector.fields.verticalAlign', [
      ['top', 'inspector.fields.verticalTop'],
      ['middle', 'inspector.fields.verticalMiddle'],
      ['bottom', 'inspector.fields.verticalBottom'],
    ]),
    num('lineHeight', 'inspector.fields.lineHeight', { min: 0.8, step: 0.05 }),
    choice('overflow', 'inspector.fields.overflow', [
      ['shrink', 'inspector.fields.overflowShrink'],
      ['wrap', 'inspector.fields.overflowWrap'],
      ['clip', 'inspector.fields.overflowClip'],
      ['warn', 'inspector.fields.overflowWarn'],
    ]),
  ],
  rect: [
    ...COMMON_FIELDS,
    ...GEOMETRY,
    num('cornerRadiusMm', 'inspector.fields.cornerRadiusMm', { min: 0 }),
    num('strokeWidthMm', 'inspector.fields.strokeWidthMm', { min: 0, step: 0.05 }),
    choice('strokeAlign', 'inspector.fields.strokeAlign', [
      ['inside', 'inspector.fields.strokeInside'],
      ['center', 'inspector.fields.strokeCenter'],
      ['outside', 'inspector.fields.strokeOutside'],
    ]),
    {
      ...choice('strokeColor', 'inspector.fields.strokeColor', [
        ['black', 'inspector.fields.colorBlack'],
        ['white', 'inspector.fields.colorWhite'],
      ]),
      tooltipKey: 'fields.strokeColor',
    },
    {
      ...choice('fill', 'inspector.fields.background', [
        ['none', 'inspector.fields.fillNone'],
        ['white', 'inspector.fields.fillWhite'],
        ['black', 'inspector.fields.fillBlack'],
      ]),
      tooltipKey: 'fields.fill',
    },
    choice('lineStyle', 'inspector.fields.lineStyle', [
      ['solid', 'inspector.fields.lineSolid'],
      ['dashed', 'inspector.fields.lineDashed'],
      ['dotted', 'inspector.fields.lineDotted'],
    ]),
  ],
  ellipse: [
    ...COMMON_FIELDS,
    ...GEOMETRY,
    num('strokeWidthMm', 'inspector.fields.strokeWidthMm', { min: 0, step: 0.05 }),
    choice('strokeAlign', 'inspector.fields.strokeAlign', [
      ['inside', 'inspector.fields.strokeInside'],
      ['center', 'inspector.fields.strokeCenter'],
      ['outside', 'inspector.fields.strokeOutside'],
    ]),
    {
      ...choice('strokeColor', 'inspector.fields.strokeColor', [
        ['black', 'inspector.fields.colorBlack'],
        ['white', 'inspector.fields.colorWhite'],
      ]),
      tooltipKey: 'fields.strokeColor',
    },
    {
      ...choice('fill', 'inspector.fields.background', [
        ['none', 'inspector.fields.fillNone'],
        ['white', 'inspector.fields.fillWhite'],
        ['black', 'inspector.fields.fillBlack'],
      ]),
      tooltipKey: 'fields.fill',
    },
    choice('lineStyle', 'inspector.fields.lineStyle', [
      ['solid', 'inspector.fields.lineSolid'],
      ['dashed', 'inspector.fields.lineDashed'],
      ['dotted', 'inspector.fields.lineDotted'],
    ]),
  ],
  line: [
    ...COMMON_FIELDS,
    num('x1', 'inspector.fields.x1'),
    num('y1', 'inspector.fields.y1'),
    num('x2', 'inspector.fields.x2'),
    num('y2', 'inspector.fields.y2'),
    num('strokeWidthMm', 'inspector.fields.strokeWidthMm', { above: 0, step: 0.05 }),
    {
      ...choice('strokeColor', 'inspector.fields.lineColor', [
        ['black', 'inspector.fields.colorBlack'],
        ['white', 'inspector.fields.colorWhite'],
      ]),
      tooltipKey: 'fields.lineColor',
    },
    choice('lineStyle', 'inspector.fields.lineStyle', [
      ['solid', 'inspector.fields.lineSolid'],
      ['dashed', 'inspector.fields.lineDashed'],
      ['dotted', 'inspector.fields.lineDotted'],
    ]),
  ],
  qr: [
    ...COMMON_FIELDS,
    { prop: 'value', labelKey: 'inspector.fields.value', type: 'textarea', wide: true },
    ...GEOMETRY,
    choice('errorCorrection', 'inspector.fields.errorCorrection', [
      ['L', 'L (7%)', true],
      ['M', 'M (15%)', true],
      ['Q', 'Q (25%)', true],
      ['H', 'H (30%)', true],
    ]),
    num('quietZoneModules', 'inspector.fields.quietZoneModules', { min: 0, step: 1, int: true }),
  ],
  barcode: [
    ...COMMON_FIELDS,
    { prop: 'value', labelKey: 'inspector.fields.value', type: 'textarea', wide: true },
    ...GEOMETRY,
    num('quietZoneModules', 'inspector.fields.quietZoneModules', { min: 0, step: 1, int: true }),
    check('showText', 'inspector.fields.showText'),
  ],
  svg: [
    ...COMMON_FIELDS,
    ...GEOMETRY,
    {
      ...choice('background', 'inspector.fields.background', [
        ['none', 'inspector.fields.fillNone'],
        ['white', 'inspector.fields.fillWhite'],
        ['black', 'inspector.fields.fillBlack'],
      ]),
      tooltipKey: 'fields.svgBackground',
      wide: true,
    },
    {
      prop: 'threshold',
      labelKey: 'inspector.fields.threshold',
      type: 'slider',
      min: 1,
      max: 254,
      step: 1,
      int: true,
      wide: true,
      tooltipKey: 'fields.svgThreshold',
    },
    { ...check('invert', 'inspector.fields.svgInvert'), tooltipKey: 'fields.svgInvert' },
  ],
};

const path = (keys) => ({
  get: (o) => keys.reduce((v, k) => v?.[k], o),
  set: (o, v) => { keys.slice(0, -1).reduce((x, k) => x[k], o)[keys.at(-1)] = v; },
});

const LABEL_FIELDS = [
  // Lower bounds are stricter than the file format so half-typed values are not applied.
  { ...num('widthMm', 'inspector.fields.labelWidthMm', { min: 5, max: 500 }), ...path(['label', 'widthMm']) },
  { ...num('heightMm', 'inspector.fields.labelHeightMm', { min: 5, max: 500 }), ...path(['label', 'heightMm']) },
  { ...num('cornerRadiusMm', 'inspector.fields.labelCornerRadiusMm', { min: 0 }), ...path(['label', 'cornerRadiusMm']) },
  { ...num('dpi', 'inspector.fields.labelDpi', { min: 72, max: 1200, step: 1, int: true }), ...path(['label', 'dpi']) },
  ...['top', 'right', 'bottom', 'left'].map((side) => ({
    ...num(`margin-${side}`, `inspector.margins.${side}`, { min: 0 }),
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

function optionText([value, label, literal]) {
  if (literal) return label;
  return typeof label === 'string' && label.startsWith('inspector.') ? t(label) : label;
}

export function createInspector({ elementHost, labelHost, layoutHost, store, commands }) {
  let elementKey = null;
  let elementBindings = [];
  let labelBindings = [];
  const layersSummary = h('summary', {}, t('inspector.layers'));
  const layersHost = h('div', { class: 'layer-list' });
  const layersSection = h('details', { class: 'panel-section layer-panel' },
    layersSummary,
    layersHost);

  function control(field, read, write, undoKey, registry) {
    const label = field.labelKey ? t(field.labelKey) : field.label;
    if (field.type === 'slider') {
      const range = h('input', {
        type: 'range',
        name: `${field.prop}-range`,
        min: String(field.min ?? 0),
        max: String(field.max ?? 100),
        step: String(field.step ?? 1),
        'aria-label': t('inspector.sliderAria', { label }),
      });
      const numberInput = h('input', {
        type: 'number',
        name: field.prop,
        min: String(field.min ?? 0),
        max: String(field.max ?? 100),
        step: String(field.step ?? 1),
      });
      if (field.tooltipKey) {
        range.dataset.tooltipKey = field.tooltipKey;
        numberInput.dataset.tooltipKey = field.tooltipKey;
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
        h('span', {}, label),
        h('div', { class: 'slider-row' }, range, numberInput));
    }
    let input;
    if (field.type === 'select') {
      input = h('select', {}, field.options.map((opt) => h('option', { value: opt[0] }, optionText(opt))));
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
    if (field.tooltipKey) input.dataset.tooltipKey = field.tooltipKey;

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

    if (field.type === 'checkbox') return h('label', { class: 'check wide' }, input, label);
    if (field.type === 'textarea' && field.prop === 'value') {
      input.id = 'element-value-input';
      const chips = h('div', { class: 'placeholder-chips', role: 'group', 'aria-label': t('inspector.placeholdersGroupAria') });
      const syncChips = () => {
        const options = placeholderOptions(store.state.records, store.state.template);
        chips.replaceChildren(...options.map((name) => {
          const placeholder = `{{${name}}}`;
          return h('button', {
            type: 'button',
            class: 'placeholder-chip',
            dataset: { tooltipKey: 'actions.placeholder-chip' },
            'aria-label': t('inspector.placeholderInsertAria', { placeholder }),
            title: t('inspector.placeholderInsertTitle', { placeholder }),
            onclick: () => {
              const start = input.selectionStart ?? input.value.length;
              const end = input.selectionEnd ?? start;
              input.setRangeText(placeholder, start, end, 'end');
              input.dispatchEvent(new Event('input', { bubbles: true }));
              input.focus();
              input.setSelectionRange(start + placeholder.length, start + placeholder.length);
            },
          }, placeholder);
        }));
      };
      registry.push(syncChips);
      syncChips();
      return h('div', { class: 'field wide' },
        h('label', { for: input.id }, label), input, chips);
    }
    return h('label', { class: `field${field.wide ? ' wide' : ''}` }, h('span', {}, label), input);
  }

  const findElement = (id) => store.state.template.elements.find((e) => e.id === id);
  const update = (fn, options) => store.update(fn, options);

  function arrangementTools(ids) {
    const makeButton = (label, title, tooltipKey, action, needsThree = false) => {
      const button = h('button', {
        type: 'button',
        dataset: { tooltipKey },
        'aria-label': title,
        title,
        onclick: () => update((t) => action(t, ids)),
      }, label);
      const sync = () => {
        const count = movableIds(store.state.template, ids).length;
        button.disabled = needsThree ? count < 3 : count < 1;
      };
      elementBindings.push(sync);
      sync();
      return button;
    };
    const align = (mode) => (tpl, selected) => alignElements(tpl, selected, mode);
    const center = (axis) => (tpl, selected) => centerOnLabel(tpl, selected, axis);
    const distribute = (axis) => (tpl, selected) => distributeElements(tpl, selected, axis);
    return h('div', { class: 'arrange-tools' },
      h('div', { class: 'arrange-row' },
        makeButton(t('inspector.alignLeft'), t('inspector.alignLeftTitle'), 'actions.align-left', align('left')),
        makeButton(t('inspector.alignCenterX'), t('inspector.alignCenterXTitle'), 'actions.align-center-x', align('centerX')),
        makeButton(t('inspector.alignRight'), t('inspector.alignRightTitle'), 'actions.align-right', align('right')),
        makeButton(t('inspector.alignTop'), t('inspector.alignTopTitle'), 'actions.align-top', align('top')),
        makeButton(t('inspector.alignCenterY'), t('inspector.alignCenterYTitle'), 'actions.align-center-y', align('centerY')),
        makeButton(t('inspector.alignBottom'), t('inspector.alignBottomTitle'), 'actions.align-bottom', align('bottom'))),
      h('div', { class: 'arrange-row' },
        makeButton(t('inspector.centerLabelX'), t('inspector.centerLabelXTitle'), 'actions.center-label-x', center('x')),
        makeButton(t('inspector.centerLabelY'), t('inspector.centerLabelYTitle'), 'actions.center-label-y', center('y')),
        makeButton(t('inspector.centerLabelBoth'), t('inspector.centerLabelBothTitle'), 'actions.center-label-both', center('both')),
        makeButton(t('inspector.distributeX'), t('inspector.distributeX'), 'actions.distribute-x', distribute('x'), true),
        makeButton(t('inspector.distributeY'), t('inspector.distributeY'), 'actions.distribute-y', distribute('y'), true)));
  }

  function fitButtons(ids) {
    const makeButton = (label, tooltipKey, axis) => {
      const button = h('button', {
        type: 'button',
        dataset: { tooltipKey },
        onclick: () => update((tpl) => fitElementsToMargins(tpl, ids, axis)),
      }, label);
      const sync = () => { button.disabled = movableIds(store.state.template, ids).length === 0; };
      elementBindings.push(sync);
      sync();
      return button;
    };
    return h('div', { class: 'buttons' },
      makeButton(t('inspector.fitWidth'), 'actions.fit-width', 'x'),
      makeButton(t('inspector.fitHeight'), 'actions.fit-height', 'y'));
  }

  function squareQrButton(id) {
    const button = h('button', {
      type: 'button',
      dataset: { tooltipKey: 'actions.make-qr-square' },
      onclick: () => update((tpl) => makeQrSquare(tpl, [id])),
    }, t('inspector.makeSquare'));
    const sync = () => { button.disabled = movableIds(store.state.template, [id]).length === 0; };
    elementBindings.push(sync);
    sync();
    return button;
  }

  function layerPreview(el) {
    if (el.type === 'svg') return typeName('svg');
    if (el.value === undefined) return typeName(el.type);
    const value = String(el.value).replace(/\s+/g, ' ').trim();
    return value.length > 32 ? `${value.slice(0, 32)}…` : value;
  }

  function renderLayers() {
    layersSummary.textContent = t('inspector.layers');
    const elements = store.state.template.elements;
    const selected = new Set(store.state.selectedIds);
    const frontToBack = elements.map((el, index) => ({ el, index })).reverse();
    layersHost.replaceChildren(...frontToBack.map(({ el, index }) => {
      const isSelected = selected.has(el.id);
      const idsToMove = isSelected ? [...selected] : [el.id];
      const name = el.name || el.id;
      const elTypeName = typeName(el.type);
      const selectButton = h('button', {
        type: 'button',
        class: `layer-main${isSelected ? ' selected' : ''}`,
        dataset: { tooltipKey: 'actions.layer-select' },
        'aria-label': `${elTypeName}: ${name}, ${layerPreview(el)}`,
        'aria-pressed': String(isSelected),
        title: `${elTypeName}: ${name}`,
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
      el.groupId && h('span', { class: 'layer-group' }, t('inspector.groupBadge')));
      const lockButton = h('button', {
        type: 'button',
        class: 'layer-action',
        dataset: { tooltipKey: 'actions.layer-toggle-lock' },
        'aria-label': t(el.locked ? 'inspector.unlockName' : 'inspector.lockName', { name }),
        title: t(el.locked ? 'inspector.unlockElement' : 'inspector.lockElement'),
        onclick: (event) => {
          event.stopPropagation();
          update((tpl) => {
            const target = tpl.elements.find((item) => item.id === el.id);
            if (target) target.locked = !target.locked;
          });
        },
      }, el.locked ? '🔒' : '🔓');
      const reorderButton = (direction, label, disabled) => h('button', {
        type: 'button',
        class: 'layer-action',
        dataset: { tooltipKey: direction > 0 ? 'actions.layer-row-up' : 'actions.layer-row-down' },
        'aria-label': t(direction > 0 ? 'inspector.layerUpName' : 'inspector.layerDownName', { name }),
        title: t(direction > 0 ? 'inspector.layerUp' : 'inspector.layerDown'),
        disabled,
        onclick: (event) => {
          event.stopPropagation();
          update((tpl) => reorderElements(tpl, idsToMove, direction));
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
      (value, coalesce) => update((tpl) => {
        tpl.elements.find((e) => e.id === id)[field.prop] = value;
      }, { coalesce }),
      `${id}:${field.prop}`,
      elementBindings,
    ));
    const lock = control(
      check('locked', 'inspector.lockSingle'),
      () => findElement(id)?.locked,
      (value) => update((tpl) => { tpl.elements.find((e) => e.id === id).locked = value; }),
      `${id}:locked`,
      elementBindings,
    );
    return [
      h('h2', {}, typeName(el.type), h('small', {}, ` ${id}`)),
      h('div', { class: 'form' }, fields, lock),
      el.value !== undefined && h('p', { class: 'help' }, t('inspector.singlePlaceholderHelp')),
      el.groupId && h('p', { class: 'help' }, t('inspector.groupHelp')),
      h('h3', {}, t('inspector.arrangeHeading')),
      arrangementTools([id]),
      el.type === 'qr' && h('div', { class: 'buttons' }, squareQrButton(id)),
      el.type === 'svg' && h('div', { class: 'buttons' },
        h('button', { type: 'button', dataset: { tooltipKey: 'actions.svg-open-trigger' }, onclick: () => commands.importSvg?.() }, t('inspector.importSvg')),
        h('button', { type: 'button', dataset: { tooltipKey: 'actions.symbol-open-trigger' }, onclick: () => commands.openSymbols?.() }, t('inspector.insertSymbol'))),
      h('h3', {}, t('inspector.fitHeading')),
      fitButtons([id]),
      h('div', { class: 'buttons' },
        h('button', { type: 'button', dataset: { tooltipKey: 'actions.duplicate' }, onclick: () => commands.duplicate() }, t('inspector.duplicate')),
        el.groupId && h('button', { type: 'button', dataset: { tooltipKey: 'actions.ungroup' }, onclick: () => commands.ungroup() }, t('inspector.ungroup')),
        h('button', { type: 'button', class: 'danger', dataset: { tooltipKey: 'actions.delete' }, onclick: () => commands.remove() }, t('inspector.delete')),
      ),
    ];
  }

  function buildMulti(ids) {
    const all = () => store.state.template.elements.filter((e) => ids.includes(e.id));
    const lock = control(
      check('locked', 'inspector.lockAll'),
      () => all().every((e) => e.locked),
      (value) => update((tpl) => tpl.elements.filter((e) => ids.includes(e.id)).forEach((e) => { e.locked = value; })),
      'multi:locked',
      elementBindings,
    );
    return [
      h('h2', {}, t('inspector.multiHeading', { count: ids.length })),
      h('div', { class: 'form' }, lock),
      h('div', { class: 'buttons' },
        h('button', { type: 'button', dataset: { tooltipKey: 'actions.group' }, onclick: () => commands.group() }, t('inspector.group')),
        h('button', { type: 'button', dataset: { tooltipKey: 'actions.ungroup' }, onclick: () => commands.ungroup() }, t('inspector.ungroup')),
      ),
      h('h3', {}, t('inspector.arrangeHeading')),
      arrangementTools(ids),
      h('h3', {}, t('inspector.fitHeading')),
      fitButtons(ids),
      h('div', { class: 'buttons' },
        h('button', { type: 'button', dataset: { tooltipKey: 'actions.duplicate' }, onclick: () => commands.duplicate() }, t('inspector.duplicate')),
        h('button', { type: 'button', class: 'danger', dataset: { tooltipKey: 'actions.delete' }, onclick: () => commands.remove() }, t('inspector.delete')),
      ),
    ];
  }

  function buildEmptyElement() {
    return [
      h('h2', {}, t('inspector.emptyTitle')),
      h('div', { class: 'empty-hint' }, t('inspector.emptyHint')),
      h('div', { class: 'buttons' },
        h('button', { type: 'button', dataset: { tooltipKey: 'actions.symbol-open-trigger' }, onclick: () => commands.openSymbols?.() }, t('inspector.insertSymbol')),
        h('button', { type: 'button', dataset: { tooltipKey: 'actions.svg-open-trigger' }, onclick: () => commands.importSvg?.() }, t('inspector.importSvg'))),
    ];
  }

  function buildLabelPanel() {
    labelBindings = [];
    const labelControl = (field) => control(
      field,
      () => field.get(store.state.template),
      (value, coalesce) => update((tpl) => field.set(tpl, value), { coalesce }),
      field.prop,
      labelBindings,
    );
    const presetRow = h('div', { class: 'preset-row' },
      PRESETS.map((preset) => h('button', {
        type: 'button',
        dataset: { tooltipKey: 'dynamic.preset', presetName: preset.name },
        title: t('inspector.presetTitle', { name: preset.name }),
        onclick: () => update((tpl) => {
          tpl.label.widthMm = preset.widthMm;
          tpl.label.heightMm = preset.heightMm;
        }),
      }, preset.name)),
    );
    const placeholders = h('p', { class: 'help' });
    labelBindings.push(() => {
      const fields = extractFields(store.state.template);
      placeholders.textContent = fields.length
        ? t('inspector.placeholdersSummary', { list: fields.map((f) => `{{${f}}}`).join(', ') })
        : t('inspector.noPlaceholders');
    });
    labelBindings.at(-1)();

    labelHost.replaceChildren(
      ...[
        h('h2', {}, t('inspector.labelHeading')),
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
    refreshLocale() {
      elementKey = null;
      buildLabelPanel();
      render();
    },
    focusValue() {
      const input = elementHost.querySelector('textarea[name="value"]');
      input?.focus();
      input?.select();
    },
  };
}
