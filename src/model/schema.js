import { calculateLayout, normalizeLayout } from './layout.js';
import { sanitizeSvg } from '../render/svgImport.js';
import { t } from '../i18n/index.js';

export const PRESETS = [
  { id: '50x30', name: '50 × 30 mm', widthMm: 50, heightMm: 30 },
  { id: '40x30', name: '40 × 30 mm', widthMm: 40, heightMm: 30 },
  { id: '30x20', name: '30 × 20 mm', widthMm: 30, heightMm: 20 },
];

export const FONT_FAMILIES = [
  'Arial, Helvetica, sans-serif',
  'Courier New, monospace',
  'Times New Roman, serif',
];

export const ELEMENT_TYPES = ['text', 'rect', 'ellipse', 'line', 'qr', 'barcode', 'svg'];

// Upper bounds keep a broken file from allocating gigantic canvases.
const MAX_LABEL_MM = 500;
const MAX_DPI = 1200;

export class ValidationError extends Error {
  constructor(errors) {
    super(t('errors.schema.invalidTemplatePrefix', { errors: errors.join('\n• ') }));
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

export function createId(prefix, taken = new Set()) {
  let id;
  do {
    id = `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
  } while (taken.has(id));
  return id;
}

/** Default element of the given type, placed inside the label. */
export function createElement(type, label, taken = new Set()) {
  const W = label.widthMm;
  const H = label.heightMm;
  const fit = (v, max) => Math.min(v, Math.max(1, max));
  const base = { id: createId(type, taken), type, groupId: null, locked: false, rotationDeg: 0, name: '' };
  switch (type) {
    case 'text':
      return {
        ...base, x: 2, y: 2, w: fit(25, W - 4), h: fit(6, H - 4), value: 'Text',
        fontSizePt: 10, fontFamily: FONT_FAMILIES[0], fontWeight: 'normal',
        fontStyle: 'normal', underline: false, textTransform: 'none', letterSpacingMm: 0,
        align: 'left', verticalAlign: 'top', lineHeight: 1.2, overflow: 'shrink',
        textColor: 'black', background: 'none', paddingMm: 0.5,
      };
    case 'rect':
      return {
        ...base, x: 2, y: 2, w: fit(15, W - 4), h: fit(10, H - 4), cornerRadiusMm: 0,
        strokeWidthMm: 0.35, strokeAlign: 'inside', strokeColor: 'black', fill: 'none', lineStyle: 'solid',
      };
    case 'line':
      return {
        ...base, x1: 2, y1: H / 2, x2: fit(W - 2, W), y2: H / 2,
        strokeWidthMm: 0.25, strokeColor: 'black', lineStyle: 'solid',
      };
    case 'ellipse':
      return {
        ...base, x: 2, y: 2, w: fit(15, W - 4), h: fit(10, H - 4),
        strokeWidthMm: 0.35, strokeAlign: 'inside', strokeColor: 'black', fill: 'none', lineStyle: 'solid',
      };
    case 'qr': {
      const side = fit(12, Math.min(W, H) - 4);
      return { ...base, x: 2, y: 2, w: side, h: side, value: 'https://example.com', errorCorrection: 'M', quietZoneModules: 2 };
    }
    case 'barcode':
      return {
        ...base, x: 2, y: 2, w: fit(30, W - 4), h: fit(11, H - 4), value: '1234567890',
        symbology: 'code128', quietZoneModules: 10, showText: true,
      };
    case 'svg': {
      const side = fit(12, Math.min(W, H) - 4);
      return {
        ...base, x: 2, y: 2, w: side, h: side,
        svgData: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" preserveAspectRatio="xMidYMid meet"><rect x="3" y="3" width="18" height="18" fill="none" stroke="#000000" stroke-width="2"/></svg>',
        mode: 'threshold', threshold: 128, background: 'white', invert: false,
      };
    }
    default:
      throw new Error(t('errors.schema.unknownElementType', { type }));
  }
}

export function createDefaultTemplate(presetId = '50x30') {
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const W = preset.widthMm;
  const H = preset.heightMm;
  const small = H < 25;
  const qrSide = small ? 8 : 12;
  const codeY = small ? 10 : 16;
  const codeH = small ? 8 : 11;
  const margin = 1;
  const inset = small ? 2 : 2.5;
  return {
    label: {
      widthMm: W,
      heightMm: H,
      cornerRadiusMm: 2,
      dpi: 203,
      marginsMm: { top: margin, right: margin, bottom: margin, left: margin },
    },
    print: { density: 3, threshold: 128 },
    layout: normalizeLayout({ mode: 'single' }),
    elements: [
      {
        id: 'title', type: 'text', groupId: null, rotationDeg: 0, name: '', x: inset, y: small ? 2 : 3, w: W - 2 * inset,
        h: small ? 6 : 10, value: '{{titel}}', fontSizePt: small ? 8 : 11,
        fontFamily: FONT_FAMILIES[0], fontWeight: 'bold', fontStyle: 'normal', underline: false,
        textTransform: 'none', letterSpacingMm: 0, align: 'left', verticalAlign: 'top',
        lineHeight: 1.2, overflow: 'shrink', textColor: 'black', background: 'none', paddingMm: 0.5, locked: false,
      },
      {
        id: 'border', type: 'rect', groupId: null, rotationDeg: 0, name: '', x: 1, y: 1, w: W - 2, h: H - 2,
        cornerRadiusMm: 1.5, strokeWidthMm: 0.35, strokeAlign: 'inside', strokeColor: 'black', fill: 'none', lineStyle: 'solid', locked: true,
      },
      {
        id: 'divider', type: 'line', groupId: null, rotationDeg: 0, name: '', x1: inset, y1: small ? 9 : 14,
        x2: W - inset, y2: small ? 9 : 14, strokeWidthMm: 0.25, strokeColor: 'black', lineStyle: 'solid', locked: false,
      },
      {
        id: 'code', type: 'qr', groupId: null, rotationDeg: 0, name: '', x: W - (small ? 1.5 : 4) - qrSide, y: codeY,
        w: qrSide, h: qrSide, value: '{{nr}}', errorCorrection: 'M', quietZoneModules: 2, locked: false,
      },
      {
        id: 'ean', type: 'barcode', groupId: null, rotationDeg: 0, name: '', x: inset, y: codeY,
        w: W - inset - qrSide - (small ? 2.5 : 5.5), h: codeH, value: '{{nr}}',
        symbology: 'code128', quietZoneModules: 10, showText: true, locked: false,
      },
    ],
  };
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const describe = (v) => (v === undefined ? t('errors.schema.missing') : t('errors.schema.isValue', { value: JSON.stringify(v) }));

/**
 * Reads one object field by field, applies defaults and collects errors.
 */
function reader(source, path, errors) {
  const out = {};
  const field = (key, check, expected, fallback) => {
    let v = source[key];
    if (v === undefined && fallback !== undefined) v = fallback;
    if (!check(v)) {
      errors.push(t('errors.schema.expected', { path, key, expected, actual: describe(v) }));
    }
    out[key] = v;
    return v;
  };
  return {
    out,
    num: (k, fallback) => field(k, isNumber, t('errors.schema.expectedNumber'), fallback),
    positive: (k, fallback) => field(k, (v) => isNumber(v) && v > 0, t('errors.schema.expectedPositive'), fallback),
    nonNegative: (k, fallback) => field(k, (v) => isNumber(v) && v >= 0, t('errors.schema.expectedNonNegative'), fallback),
    atLeast: (k, min, fallback) => field(k, (v) => isNumber(v) && v >= min, t('errors.schema.expectedAtLeast', { min }), fallback),
    int: (k, min, max, fallback) => field(
      k,
      (v) => Number.isInteger(v) && v >= min && v <= max,
      max === Infinity ? t('errors.schema.expectedIntAtLeast', { min }) : t('errors.schema.expectedIntRange', { min, max }),
      fallback,
    ),
    str: (k, fallback) => field(k, (v) => typeof v === 'string', t('errors.schema.expectedString'), fallback),
    nonEmpty: (k) => field(k, (v) => typeof v === 'string' && v.trim() !== '', t('errors.schema.expectedNonEmptyString')),
    bool: (k, fallback) => field(k, (v) => typeof v === 'boolean', t('errors.schema.expectedBool'), fallback),
    oneOf: (k, values, fallback) => field(
      k,
      (v) => values.includes(v),
      values.map((x) => `"${x}"`).join(' | '),
      fallback,
    ),
  };
}

function validateLabel(raw, errors) {
  if (!isObject(raw)) {
    errors.push(t('errors.schema.labelObject', { actual: describe(raw) }));
    return null;
  }
  const r = reader(raw, 'label', errors);
  for (const key of ['widthMm', 'heightMm']) {
    const v = r.positive(key);
    if (isNumber(v) && v > MAX_LABEL_MM) errors.push(t('errors.schema.labelMaxMm', { key, max: MAX_LABEL_MM }));
  }
  r.nonNegative('cornerRadiusMm', 0);
  r.int('dpi', 1, MAX_DPI, 203);
  if (!isObject(raw.marginsMm)) {
    errors.push(t('errors.schema.marginsObject', { actual: describe(raw.marginsMm) }));
  } else {
    const m = reader(raw.marginsMm, 'label.marginsMm', errors);
    for (const side of ['top', 'right', 'bottom', 'left']) m.nonNegative(side);
    r.out.marginsMm = m.out;
  }
  return r.out;
}

function validateElement(raw, index, ids, errors) {
  const path = `elements[${index}]`;
  if (!isObject(raw)) {
    errors.push(t('errors.schema.elementObject', { path, actual: describe(raw) }));
    return null;
  }
  const r = reader(raw, path, errors);
  const id = r.nonEmpty('id');
  if (typeof id === 'string' && id.trim() !== '') {
    if (ids.has(id)) errors.push(t('errors.schema.duplicateId', { path, id }));
    ids.add(id);
  }
  const type = r.oneOf('type', ELEMENT_TYPES);
  const groupId = raw.groupId === undefined ? null : raw.groupId;
  if (groupId !== null && typeof groupId !== 'string') {
    errors.push(t('errors.schema.groupIdType', { path, actual: describe(groupId) }));
  }
  r.out.groupId = groupId;
  r.bool('locked', false);
  r.oneOf('rotationDeg', [0, 90, 180, 270], 0);
  r.str('name', '');

  const box = () => {
    r.num('x');
    r.num('y');
    r.positive('w');
    r.positive('h');
  };

  switch (type) {
    case 'text':
      box();
      r.str('value');
      r.positive('fontSizePt');
      r.nonEmpty('fontFamily');
      r.oneOf('fontWeight', ['normal', 'bold'], 'normal');
      r.oneOf('fontStyle', ['normal', 'italic'], 'normal');
      r.bool('underline', false);
      r.oneOf('textTransform', ['none', 'uppercase', 'lowercase'], 'none');
      const letterSpacingMm = r.nonNegative('letterSpacingMm', 0);
      if (isNumber(letterSpacingMm) && letterSpacingMm > 5) {
        errors.push(t('errors.schema.letterSpacingMax', { path }));
      }
      r.oneOf('align', ['left', 'center', 'right']);
      r.oneOf('verticalAlign', ['top', 'middle', 'bottom'], 'top');
      r.atLeast('lineHeight', 0.8, 1.2);
      r.oneOf('overflow', ['clip', 'wrap', 'shrink', 'warn']);
      if (raw.inverted !== undefined) {
        errors.push(t('errors.schema.legacyInvertedRejected', { path }));
      }
      r.oneOf('textColor', ['black', 'white']);
      r.oneOf('background', ['none', 'white', 'black']);
      r.nonNegative('paddingMm', 0.5);
      break;
    case 'rect':
      box();
      r.nonNegative('cornerRadiusMm', 0);
      r.nonNegative('strokeWidthMm');
      r.oneOf('strokeAlign', ['center', 'inside', 'outside']);
      r.oneOf('strokeColor', ['black', 'white']);
      r.oneOf('fill', ['none', 'black', 'white']);
      r.oneOf('lineStyle', ['solid', 'dashed', 'dotted'], 'solid');
      break;
    case 'ellipse':
      box();
      r.nonNegative('strokeWidthMm', 0.35);
      r.oneOf('strokeAlign', ['center', 'inside', 'outside'], 'inside');
      r.oneOf('strokeColor', ['black', 'white']);
      r.oneOf('fill', ['none', 'black', 'white']);
      r.oneOf('lineStyle', ['solid', 'dashed', 'dotted'], 'solid');
      break;
    case 'line':
      r.num('x1');
      r.num('y1');
      r.num('x2');
      r.num('y2');
      r.positive('strokeWidthMm');
      r.oneOf('strokeColor', ['black', 'white']);
      r.oneOf('lineStyle', ['solid', 'dashed', 'dotted'], 'solid');
      break;
    case 'qr':
      box();
      r.str('value');
      r.oneOf('errorCorrection', ['L', 'M', 'Q', 'H'], 'M');
      r.int('quietZoneModules', 0, Infinity, 2);
      break;
    case 'barcode':
      box();
      r.str('value');
      r.oneOf('symbology', ['code128']);
      r.int('quietZoneModules', 0, Infinity, 10);
      r.bool('showText', true);
      break;
    case 'svg': {
      box();
      const svgData = r.nonEmpty('svgData');
      if (typeof svgData === 'string' && svgData.trim() !== '') {
        try {
          r.out.svgData = sanitizeSvg(svgData).svgData;
        } catch (err) {
          errors.push(`${path}.svgData: ${err.message}`);
        }
      }
      r.oneOf('mode', ['threshold'], 'threshold');
      r.int('threshold', 1, 254, 128);
      r.oneOf('background', ['none', 'white', 'black']);
      r.bool('invert', false);
      break;
    }
    default:
      break;
  }
  return r.out;
}

function validateLayout(raw, errors) {
  if (raw === undefined) return normalizeLayout({ mode: 'single' });
  if (!isObject(raw)) {
    errors.push(t('errors.schema.layoutObject', { actual: describe(raw) }));
    return normalizeLayout({ mode: 'single' });
  }
  const r = reader(raw, 'layout', errors);
  r.oneOf('mode', ['single', 'multiple'], 'single');
  r.positive('carrierWidthMm', 50);
  r.positive('carrierHeightMm', 30);
  r.int('rows', 1, 100, 1);
  r.int('columns', 1, 100, 1);
  r.oneOf('rotationDeg', [0, 90], 0);
  r.nonNegative('gapXmm', 0);
  r.nonNegative('gapYmm', 0);
  r.bool('showGuides', false);
  r.oneOf('fillOrder', ['row-major', 'column-major'], 'row-major');
  if (!isObject(raw.margin)) {
    errors.push(t('errors.schema.layoutMarginObject', { actual: describe(raw.margin) }));
  } else {
    const m = reader(raw.margin, 'layout.margin', errors);
    m.nonNegative('top', 0);
    m.nonNegative('right', 0);
    m.nonNegative('bottom', 0);
    m.nonNegative('left', 0);
    r.out.margin = m.out;
  }
  return normalizeLayout(r.out);
}

/** Returns a normalized copy of the template or throws {@link ValidationError}. */
export function validateTemplate(raw) {
  const errors = [];
  if (!isObject(raw)) throw new ValidationError([t('errors.schema.rootObject')]);

  if (raw.version !== undefined) {
    errors.push(t('errors.schema.legacyVersionRejected', { actual: describe(raw.version) }));
  }

  const label = validateLabel(raw.label, errors);

  const printRaw = raw.print === undefined ? {} : raw.print;
  let print = null;
  if (!isObject(printRaw)) {
    errors.push(t('errors.schema.printObject', { actual: describe(printRaw) }));
  } else {
    const p = reader(printRaw, 'print', errors);
    p.int('density', 1, 5, 3);
    p.int('threshold', 1, 254, 128);
    print = p.out;
  }

  let elements = [];
  if (!Array.isArray(raw.elements)) {
    errors.push(t('errors.schema.elementsArray', { actual: describe(raw.elements) }));
  } else {
    const ids = new Set();
    elements = raw.elements.map((el, i) => validateElement(el, i, ids, errors));
  }

  if (errors.length) throw new ValidationError(errors);
  const layout = validateLayout(raw.layout, errors);
  if (errors.length) throw new ValidationError(errors);
  if (layout.mode === 'multiple') {
    const layoutCheck = calculateLayout(label, layout);
    for (const error of layoutCheck.errors) errors.push(`layout: ${error}`);
  }
  if (errors.length) throw new ValidationError(errors);
  return { label, print, layout, elements };
}

export function parseTemplateJson(text) {
  let data;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new ValidationError([t('errors.schema.invalidJson', { error: e.message })]);
  }
  return validateTemplate(data);
}
