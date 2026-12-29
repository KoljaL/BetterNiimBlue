import test from 'node:test';
import assert from 'node:assert/strict';
import { mmToPx, ptToPx, alignTo8, getPrintSize } from '../src/model/units.js';
import {
  createDefaultTemplate, createElement, validateTemplate, parseTemplateJson, ValidationError, PRESETS,
} from '../src/model/schema.js';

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
    for (const type of ['text', 'rect', 'line', 'qr', 'barcode']) {
      t.elements.push(createElement(type, t.label, new Set(t.elements.map((e) => e.id))));
    }
    assert.deepEqual(validateTemplate(structuredClone(t)), t);
  }
});

test('defaults are applied to optional fields', () => {
  const result = validateTemplate({
    version: 1,
    label: { widthMm: 40, heightMm: 30, marginsMm: { top: 0, right: 0, bottom: 0, left: 0 } },
    elements: [{ id: 'q', type: 'qr', x: 0, y: 0, w: 10, h: 10, value: 'a' }],
  });
  assert.equal(result.label.dpi, 203);
  assert.equal(result.label.cornerRadiusMm, 0);
  assert.deepEqual(result.print, { density: 3, threshold: 128 });
  assert.deepEqual(result.elements[0], {
    id: 'q', type: 'qr', groupId: null, locked: false, x: 0, y: 0, w: 10, h: 10, value: 'a',
    errorCorrection: 'M', quietZoneModules: 2,
  });
});

const broken = (mutate) => {
  const t = createDefaultTemplate('50x30');
  mutate(t);
  return () => validateTemplate(t);
};

test('invalid imports are rejected with the path of the offending field', () => {
  const cases = [
    [(t) => { t.version = 2; }, /version: 2 wird nicht unterstützt/],
    [(t) => { t.version = '1'; }, /version/],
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
    [(t) => { t.elements[1].strokeAlign = 'middle'; }, /strokeAlign/],
    [(t) => { t.elements[1].fill = 'red'; }, /fill/],
    [(t) => { t.elements[2].strokeWidthMm = 0; }, /strokeWidthMm/],
    [(t) => { t.elements[3].quietZoneModules = 1.5; }, /quietZoneModules/],
    [(t) => { t.elements[4].symbology = 'ean13'; }, /symbology/],
  ];
  for (const [mutate, pattern] of cases) {
    assert.throws(broken(mutate), (e) => e instanceof ValidationError && pattern.test(e.message), String(pattern));
  }
});

test('all errors are collected and non-JSON input is reported', () => {
  assert.throws(broken((t) => { t.label.widthMm = -1; t.elements[0].h = -1; }), (e) => e.errors.length === 2);
  assert.throws(() => parseTemplateJson('{ nope'), /Kein gültiges JSON/);
  assert.throws(() => parseTemplateJson('[]'), /JSON-Objekt/);
  assert.throws(() => parseTemplateJson('null'), ValidationError);
});

test('a UTF-8 BOM does not break template import', () => {
  const t = createDefaultTemplate('30x20');
  assert.deepEqual(parseTemplateJson(`\uFEFF${JSON.stringify(t)}`), t);
});
