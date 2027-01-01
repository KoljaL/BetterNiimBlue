import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { mmToPx, ptToPx, alignTo8, getPrintSize } from '../src/model/units.js';
import {
  createDefaultTemplate, createElement, validateTemplate, parseTemplateJson, ValidationError, PRESETS,
} from '../src/model/schema.js';
import { calculateLayout, packSeries, planCarrierLayouts, scaleTemplate } from '../src/model/layout.js';
import { BUILT_IN_TEMPLATES, builtInTemplate } from '../src/data/templates.js';
import { createStore, getBounds } from '../src/state.js';
import { setLocale } from '../src/i18n/index.js';
import { memoryStorage, createXmlDomParser } from './helpers.js';

globalThis.DOMParser = createXmlDomParser();

test('unit conversion matches the specification', () => {
  assert.equal(mmToPx(50, 203), 400);
  assert.equal(mmToPx(30, 203), 240);
  assert.equal(mmToPx(1, 203), 8);
  assert.equal(ptToPx(72, 203), 203);
});

test('only the print head axis is padded to a multiple of 8', () => {
  const label = { widthMm: 50.5, heightMm: 30.5, dpi: 203 };
  assert.deepEqual(getPrintSize(label, 'top'), { contentWidth: 404, contentHeight: 244, width: 408, height: 244 });
  assert.deepEqual(getPrintSize(label, 'left'), { contentWidth: 404, contentHeight: 244, width: 404, height: 248 });
  assert.equal(alignTo8(400), 400);
  assert.equal(alignTo8(401), 408);
});

test('presets and new elements are valid templates', () => {
  for (const preset of PRESETS) {
    const t = createDefaultTemplate(preset.id);
    for (const type of ['text', 'rect', 'ellipse', 'line', 'qr', 'barcode', 'svg']) {
      t.elements.push(createElement(type, t.label, new Set(t.elements.map((e) => e.id))));
    }
    assert.deepEqual(validateTemplate(structuredClone(t)), t);
  }
});

test('built-in templates are valid, fit their labels and support both carrier formats', () => {
  assert.ok(BUILT_IN_TEMPLATES.length >= 10);
  assert.equal(new Set(BUILT_IN_TEMPLATES.map((entry) => entry.id)).size, BUILT_IN_TEMPLATES.length);
  for (const format of ['single', 'double']) {
    assert.ok(BUILT_IN_TEMPLATES.filter((entry) => entry.format === format).length >= 5);
  }
  for (const entry of BUILT_IN_TEMPLATES) {
    assert.ok(['single', 'double'].includes(entry.format), entry.id);
    const template = validateTemplate(builtInTemplate(entry));
    const double = entry.format === 'double';
    assert.equal(template.label.widthMm, double ? 25 : 50, entry.id);
    assert.equal(template.label.heightMm, 30, entry.id);
    const layout = calculateLayout(template.label, template.layout);
    assert.deepEqual(layout.errors, [], entry.id);
    assert.equal(layout.slots.length, double ? 2 : 1, entry.id);
    if (double) {
      assert.equal(template.layout.carrierWidthMm, 50, entry.id);
      assert.equal(template.layout.carrierHeightMm, 30, entry.id);
      assert.deepEqual(layout.slots.map(({ x, y }) => [x, y]), [[0, 0], [25, 0]], entry.id);
    }
    for (const element of template.elements) {
      const { x, y, w, h } = getBounds(element);
      assert.ok(x >= 0 && y >= 0 && x + w <= template.label.widthMm && y + h <= 30, `${entry.id}: ${element.id}`);
    }
  }
});

test('everyday template contains an editable QR label without a barcode', () => {
  const entry = BUILT_IN_TEMPLATES.find(({ id }) => id === 'everyday-essentials');
  assert.ok(entry);
  const template = validateTemplate(structuredClone(builtInTemplate(entry)));
  assert.ok(template.elements.some(({ type, value }) => type === 'text' && value === 'Made to organize'));
  assert.ok(template.elements.some(({ type, value }) => type === 'qr' && value === 'https://example.com'));
  assert.ok(!template.elements.some(({ type }) => type === 'barcode'));
});

test('example templates use version 3 and contain the new element defaults', () => {
  const directory = new URL('../beispiel-layouts/', import.meta.url);
  const files = readdirSync(directory).filter((name) => name.endsWith('.json'));
  let count = 0;
  for (const name of files) {
    const raw = JSON.parse(readFileSync(new URL(name, directory), 'utf8'));
    if (!Array.isArray(raw.elements)) continue;
    count += 1;
    const template = validateTemplate(raw);
    assert.equal(template.version, 3, name);
    for (const element of template.elements) {
      assert.equal(typeof element.name, 'string', `${name}:${element.id}`);
      assert.ok([0, 90, 180, 270].includes(element.rotationDeg), `${name}:${element.id}`);
      if (element.type === 'text') {
        assert.equal(typeof element.inverted, 'boolean', `${name}:${element.id}`);
        assert.equal(typeof element.paddingMm, 'number', `${name}:${element.id}`);
      }
      if (element.type === 'rect' || element.type === 'line') {
        assert.ok(['solid', 'dashed', 'dotted'].includes(element.lineStyle), `${name}:${element.id}`);
      }
    }
  }
  assert.equal(count, 8);
});

test('loading a built-in template is undoable and edits do not change the catalog', () => {
  const entry = BUILT_IN_TEMPLATES[0];
  const original = JSON.stringify(entry);
  const store = createStore({ storage: memoryStorage() });
  const previous = structuredClone(store.state.template);
  store.replaceTemplate(validateTemplate(builtInTemplate(entry)));
  store.update((template) => { template.elements[1].value = 'Geändert'; });
  assert.equal(JSON.stringify(entry), original);
  store.undo();
  store.undo();
  assert.deepEqual(store.state.template, previous);
});

test('defaults are applied to optional fields', () => {
  const result = validateTemplate({
    version: 3,
    label: { widthMm: 40, heightMm: 30, marginsMm: { top: 0, right: 0, bottom: 0, left: 0 } },
    elements: [
      { id: 'q', type: 'qr', x: 0, y: 0, w: 10, h: 10, value: 'a' },
      {
        id: 't', type: 'text', x: 0, y: 0, w: 10, h: 5, value: 'a',
        fontSizePt: 10, fontFamily: 'Arial', align: 'left', overflow: 'clip',
      },
      { id: 'e', type: 'ellipse', x: 0, y: 0, w: 10, h: 5 },
    ],
  });
  assert.equal(result.label.dpi, 203);
  assert.equal(result.label.cornerRadiusMm, 0);
  assert.deepEqual(result.print, { density: 3, threshold: 128 });
  assert.deepEqual(result.elements[0], {
    id: 'q', type: 'qr', groupId: null, locked: false, rotationDeg: 0, name: '', x: 0, y: 0, w: 10, h: 10, value: 'a',
    errorCorrection: 'M', quietZoneModules: 2,
  });
  assert.deepEqual(result.elements[2], {
    id: 'e', type: 'ellipse', groupId: null, locked: false, rotationDeg: 0, name: '',
    x: 0, y: 0, w: 10, h: 5, strokeWidthMm: 0.35, strokeAlign: 'inside', fill: 'none', lineStyle: 'solid',
  });
  assert.equal(result.elements[1].rotationDeg, 0);
  assert.equal(result.elements[1].name, '');
  assert.equal(result.elements[1].fontStyle, 'normal');
  assert.equal(result.elements[1].underline, false);
  assert.equal(result.elements[1].textTransform, 'none');
  assert.equal(result.elements[1].letterSpacingMm, 0);
  assert.equal(result.elements[1].inverted, false);
  assert.equal(result.elements[1].paddingMm, 0.5);
});

const broken = (mutate) => {
  const t = createDefaultTemplate('50x30');
  mutate(t);
  return () => validateTemplate(t);
};

test('invalid imports are rejected with the path of the offending field', () => {
  const cases = [
    [(t) => { t.version = 1; }, /version: erwartet ausschließlich 3/],
    [(t) => { t.version = 2; }, /version: erwartet ausschließlich 3/],
    [(t) => { t.version = 4; }, /version: erwartet ausschließlich 3/],
    [(t) => { t.version = '3'; }, /version/],
    [(t) => { delete t.version; }, /version/],
    [(t) => { t.label.widthMm = 0; }, /label\.widthMm/],
    [(t) => { t.label.widthMm = 1e9; }, /maximal/],
    [(t) => { t.label.dpi = 203.5; }, /label\.dpi/],
    [(t) => { delete t.label.marginsMm; }, /label\.marginsMm/],
    [(t) => { t.label.marginsMm.left = -1; }, /label\.marginsMm\.left/],
    [(t) => { t.print.density = 6; }, /print\.density/],
    [(t) => { t.print.threshold = 255; }, /print\.threshold/],
    [(t) => { t.elements = {}; }, /elements: erwartet ein Array/],
    [(t) => { t.elements[1].id = 'title'; }, /nicht eindeutig/],
    [(t) => { t.elements[0].type = 'image'; }, /elements\[0\]\.type/],
    [(t) => { t.elements[0].w = 0; }, /elements\[0\]\.w/],
    [(t) => { t.elements[0].x = '2'; }, /elements\[0\]\.x/],
    [(t) => { delete t.elements[0].value; }, /elements\[0\]\.value/],
    [(t) => { t.elements[0].lineHeight = 0.5; }, /lineHeight/],
    [(t) => { t.elements[0].overflow = 'scroll'; }, /overflow/],
    [(t) => { t.elements[0].groupId = 7; }, /groupId/],
    [(t) => { t.elements[0].locked = 'yes'; }, /locked/],
    [(t) => { t.elements[0].rotationDeg = 45; }, /rotationDeg/],
    [(t) => { t.elements[0].name = 7; }, /name/],
    [(t) => { t.elements[0].inverted = 'yes'; }, /inverted/],
    [(t) => { t.elements[0].paddingMm = -1; }, /paddingMm/],
    [(t) => { t.elements[0].fontStyle = 'oblique'; }, /fontStyle/],
    [(t) => { t.elements[0].underline = 'yes'; }, /underline/],
    [(t) => { t.elements[0].textTransform = 'capitalize'; }, /textTransform/],
    [(t) => { t.elements[0].letterSpacingMm = -0.1; }, /letterSpacingMm/],
    [(t) => { t.elements[0].letterSpacingMm = 5.1; }, /letterSpacingMm/],
    [(t) => { t.elements[1].strokeAlign = 'middle'; }, /strokeAlign/],
    [(t) => { t.elements[1].fill = 'red'; }, /fill/],
    [(t) => { t.elements[1].lineStyle = 'wave'; }, /lineStyle/],
    [(t) => { t.elements[2].lineStyle = 'wave'; }, /lineStyle/],
    [(t) => { t.elements.push({ ...createElement('ellipse', t.label), fill: 'red' }); }, /fill/],
    [(t) => { t.elements.push({ ...createElement('ellipse', t.label), lineStyle: 'zigzag' }); }, /lineStyle/],
    [(t) => { t.elements.push({ ...createElement('svg', t.label), svgData: '<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>' }); }, /svgData|script/i],
    [(t) => { t.elements.push({ ...createElement('svg', t.label), svgData: '' }); }, /svgData/],
    [(t) => { t.elements.push({ ...createElement('svg', t.label), mode: 'dither' }); }, /mode/],
    [(t) => { t.elements.push({ ...createElement('svg', t.label), threshold: 0 }); }, /threshold/],
    [(t) => { t.elements.push({ ...createElement('svg', t.label), threshold: 255 }); }, /threshold/],
    [(t) => { t.elements.push({ ...createElement('svg', t.label), invert: 'yes' }); }, /invert/],
    [(t) => { t.elements[2].strokeWidthMm = 0; }, /strokeWidthMm/],
    [(t) => { t.elements[3].quietZoneModules = 1.5; }, /quietZoneModules/],
    [(t) => { t.elements[4].symbology = 'ean13'; }, /symbology/],
    [(t) => {
      t.layout = {
        mode: 'multiple', carrierWidthMm: 10, carrierHeightMm: 10,
        rows: 2, columns: 2, rotationDeg: 0, gapXmm: 0, gapYmm: 0,
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
        fillOrder: 'row-major', showGuides: false,
      };
    }, /layout:/],
  ];
  setLocale('de');
  try {
    for (const [mutate, pattern] of cases) {
      assert.throws(broken(mutate), (e) => e instanceof ValidationError && pattern.test(e.message), String(pattern));
    }
  } finally {
    setLocale('en');
  }
});

test('all errors are collected and non-JSON input is reported', () => {
  assert.throws(broken((t) => { t.label.widthMm = -1; t.elements[0].h = -1; }), (e) => e.errors.length === 2);
  setLocale('de');
  try {
    assert.throws(() => parseTemplateJson('{ nope'), /Kein gültiges JSON/);
    assert.throws(() => parseTemplateJson('[]'), /JSON-Objekt/);
    assert.throws(() => parseTemplateJson('null'), ValidationError);
  } finally {
    setLocale('en');
  }
});

test('a UTF-8 BOM does not break template import', () => {
  const t = createDefaultTemplate('30x20');
  assert.deepEqual(parseTemplateJson(`\uFEFF${JSON.stringify(t)}`), t);
});

test('version 3 templates default to single-label layout and persist layout', () => {
  const current = {
    version: 3,
    label: { widthMm: 10, heightMm: 50, marginsMm: { top: 0, right: 0, bottom: 0, left: 0 } },
    elements: [],
  };
  const validated = validateTemplate(current);
  assert.equal(validated.layout.mode, 'single');
  assert.equal(createDefaultTemplate('50x30').layout.mode, 'single');
  setLocale('de');
  try {
    assert.throws(() => validateTemplate({ ...current, version: 2 }), /version: erwartet ausschließlich 3/);
  } finally {
    setLocale('en');
  }
});

test('rotated bounds and line endpoints use the shared clockwise geometry', () => {
  assert.deepEqual(getBounds({ type: 'rect', x: 10, y: 5, w: 8, h: 4, rotationDeg: 90 }), {
    x: 12, y: 3, w: 4, h: 8,
  });
  assert.deepEqual(getBounds({ type: 'rect', x: 10, y: 5, w: 8, h: 4, rotationDeg: 270 }), {
    x: 12, y: 3, w: 4, h: 8,
  });
  assert.deepEqual(getBounds({ type: 'rect', x: 10, y: 5, w: 8, h: 4, rotationDeg: 180 }), {
    x: 10, y: 5, w: 8, h: 4,
  });
  assert.deepEqual(getBounds({
    type: 'line', x1: 1, y1: 2, x2: 5, y2: 2, rotationDeg: 90,
  }), { x: 3, y: 0, w: 0, h: 4 });
});

test('carrier layout calculates the 50 x 30 examples and rejects overflow', () => {
  const label = { widthMm: 10, heightMm: 50 };
  const rotated = calculateLayout(label, {
    mode: 'multiple', carrierWidthMm: 50, carrierHeightMm: 30,
    rows: 3, columns: 1, rotationDeg: 90, gapXmm: 0, gapYmm: 0,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });
  assert.equal(rotated.errors.length, 0);
  assert.equal(rotated.slots.length, 3);
  assert.deepEqual(rotated.slots.map((s) => [s.x, s.y]), [[0, 0], [0, 10], [0, 20]]);

  const horizontal = calculateLayout({ widthMm: 10, heightMm: 30 }, {
    mode: 'multiple', carrierWidthMm: 50, carrierHeightMm: 30,
    rows: 1, columns: 5, rotationDeg: 0, gapXmm: 0, gapYmm: 0,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });
  assert.equal(horizontal.errors.length, 0);
  assert.equal(horizontal.slots.length, 5);

  const overflow = calculateLayout(label, {
    mode: 'multiple', carrierWidthMm: 20, carrierHeightMm: 20,
    rows: 2, columns: 2, rotationDeg: 90, gapXmm: 1, gapYmm: 1,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });
  assert.ok(overflow.errors.length);
});

test('packSeries expands copies before filling and leaves the final page partially empty', () => {
  const layout = {
    mode: 'multiple', carrierWidthMm: 50, carrierHeightMm: 30,
    rows: 1, columns: 3, rotationDeg: 0, gapXmm: 0, gapYmm: 0,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  };
  const items = [
    { data: { nr: 'A' }, copies: 2, label: 'A' },
    { data: { nr: 'B' }, copies: 1, label: 'B' },
  ];
  const packed = packSeries(items, { widthMm: 10, heightMm: 30 }, layout);
  assert.equal(packed.errors.length, 0);
  assert.equal(packed.pages.length, 1);
  assert.deepEqual(packed.pages[0].slots.map((slot) => slot.item?.data.nr ?? null), ['A', 'A', 'B']);

  const seven = Array.from({ length: 7 }, (_, i) => ({ data: { nr: i + 1 }, copies: 1, label: `#${i + 1}` }));
  const sevenPacked = packSeries(seven, { widthMm: 10, heightMm: 30 }, layout);
  assert.deepEqual(sevenPacked.pages.map((page) => page.slots.filter((slot) => slot.item).length), [3, 3, 1]);
  assert.equal(sevenPacked.pages[2].slots.at(-1).item, null);
});

test('carrier planner selects valid exact-count variants and prefers 0 degrees on ties', () => {
  const four = planCarrierLayouts(
    { widthMm: 50, heightMm: 30, gapXmm: 0, gapYmm: 0, margin: { top: 0, right: 0, bottom: 0, left: 0 } },
    4, 'auto', { widthMm: 50, heightMm: 30 }, 203,
  );
  assert.ok(four.some((variant) => variant.rows === 2 && variant.columns === 2));
  assert.equal(four.selected.rows, 2);
  assert.equal(four.selected.columns, 2);
  assert.equal(four.selected.rotationDeg, 0);
  assert.equal(four.selected.widthPx, 200);
  assert.equal(four.selected.heightPx, 120);

  const small = planCarrierLayouts(
    { widthMm: 40, heightMm: 12, gapXmm: 0, gapYmm: 0, margin: { top: 0, right: 0, bottom: 0, left: 0 } },
    5, 0, { widthMm: 20, heightMm: 10 }, 203,
  );
  assert.ok(small.every((variant) => variant.widthMm >= 0 && variant.heightMm >= 0));

  const preset = planCarrierLayouts(
    { widthMm: 75, heightMm: 50, gapXmm: 0, gapYmm: 0, margin: { top: 0, right: 0, bottom: 0, left: 0 } },
    4, 'auto', { widthMm: 50, heightMm: 30 }, 203,
  );
  assert.ok(preset.some((variant) => !variant.excludedReasons.length));
});

test('template scaling scales all element geometry and supports upscale', () => {
  const template = createDefaultTemplate('50x30');
  const scaled = scaleTemplate(template, 0.5, { x: 0, y: 0 }, { widthMm: 25, heightMm: 15 });
  assert.equal(scaled.label.widthMm, 25);
  assert.equal(scaled.label.heightMm, 15);
  assert.equal(scaled.elements.find((element) => element.id === 'title').fontSizePt, 5.5);
  assert.equal(scaled.elements.find((element) => element.id === 'border').cornerRadiusMm, 0.75);
  assert.equal(scaled.elements.find((element) => element.id === 'divider').strokeWidthMm, 0.13);
  assert.equal(scaled.elements.find((element) => element.id === 'code').quietZoneModules, 2);
  assert.equal(scaled.elements.find((element) => element.id === 'title').locked, false);

  const up = scaleTemplate(scaled, 2, { x: 0, y: 0 }, { widthMm: 50, heightMm: 30 });
  assert.equal(up.label.widthMm, 50);
  assert.equal(up.label.heightMm, 30);
  assert.equal(up.elements.find((element) => element.id === 'title').fontSizePt, 11);
});

test('template scaling uses rotated element bounds when centering', () => {
  const template = createDefaultTemplate('50x30');
  template.elements = [{ id: 'rotated', type: 'rect', x: 10, y: 10, w: 8, h: 4, rotationDeg: 90 }];
  const scaled = scaleTemplate(template, 2, { x: 0, y: 0 }, { widthMm: 50, heightMm: 30 });
  assert.deepEqual(getBounds(scaled.elements[0]), { x: 21, y: 7, w: 8, h: 16 });
});

test('all example template JSON files in beispiel-layouts contain complete version 3 fields', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const dir = new URL('../beispiel-layouts/', import.meta.url);
  const files = readdirSync(dir).filter((name) => name.endsWith('.json')).sort();
  let templateCount = 0;
  for (const name of files) {
    const raw = JSON.parse(readFileSync(new URL(name, dir), 'utf8'));
    if (Array.isArray(raw)) continue;
    templateCount += 1;
    assert.equal(raw.version, 3, name);
    for (const el of raw.elements) {
      assert.equal(typeof el.rotationDeg, 'number', `${name}:${el.id}:rotationDeg`);
      assert.equal(typeof el.name, 'string', `${name}:${el.id}:name`);
      assert.equal(typeof el.locked, 'boolean', `${name}:${el.id}:locked`);
      assert.ok(el.groupId === null || typeof el.groupId === 'string', `${name}:${el.id}:groupId`);
      if (el.type === 'rect' || el.type === 'line' || el.type === 'ellipse') {
        assert.ok(['solid', 'dashed', 'dotted'].includes(el.lineStyle), `${name}:${el.id}:lineStyle`);
      }
      if (el.type === 'text') {
        assert.ok(['normal', 'italic'].includes(el.fontStyle), `${name}:${el.id}:fontStyle`);
        assert.equal(typeof el.underline, 'boolean', `${name}:${el.id}:underline`);
        assert.ok(['none', 'uppercase', 'lowercase'].includes(el.textTransform), `${name}:${el.id}:textTransform`);
        assert.equal(typeof el.letterSpacingMm, 'number', `${name}:${el.id}:letterSpacingMm`);
        assert.equal(typeof el.inverted, 'boolean', `${name}:${el.id}:inverted`);
        assert.equal(typeof el.paddingMm, 'number', `${name}:${el.id}:paddingMm`);
      }
    }
  }
  assert.equal(templateCount, 8);
});
