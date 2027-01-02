import test from 'node:test';
import assert from 'node:assert/strict';
import { PATTERNS, encodeCode128, encodeCode128Symbols } from '../src/render/code128.js';
import { layoutCode, layoutCode128, layoutQr } from '../src/render/barcodeLayout.js';
import { mmToPx } from '../src/model/units.js';
import { layoutText } from '../src/render/textLayout.js';
import { rectGeometry, buildScene, warningElementIds } from '../src/render/scene.js';
import { drawScene, renderCarrierCanvas, renderPrintCanvas } from '../src/render/printCanvas.js';
import { renderScene } from '../src/render/svgRenderer.js';
import { chooseRulerSteps, buildRulerTicks } from '../src/render/ruler.js';
import { firstContextByIndex } from '../src/ui/batchPanel.js';
import { createDefaultTemplate } from '../src/model/schema.js';
import {
  sanitizeSvg, isSvgFile, SvgImportError, MAX_SVG_CHARS, MAX_SVG_VIEWBOX, SVG_RASTER_MAX_PX,
} from '../src/render/svgImport.js';
import {
  binarizeSvgPixels, svgRasterSize, ensureSvgRaster, ensureTemplateSvgRasters,
  getSvgRasterError, clearSvgRasterCache,
} from '../src/render/svgRaster.js';
import { SYMBOL_LIBRARY, searchSymbols } from '../src/data/symbols.js';
import { setLocale } from '../src/i18n/index.js';
import { loadVendor, fakeMeasurer, createXmlDomParser } from './helpers.js';

loadVendor('qrcode.js');
globalThis.DOMParser = createXmlDomParser();
const services = { measurer: fakeMeasurer, qrcodeLib: globalThis.qrcode };

/** Independent decoder: bit array → symbol values → text, verifying stop and checksum. */
function decode(bits) {
  const widths = [];
  for (let i = 0, run = 1; i < bits.length; i += 1, run += 1) {
    if (bits[i] !== bits[i + 1]) {
      widths.push(run);
      run = 0;
    }
  }
  const symbols = [];
  for (let i = 0; i < widths.length;) {
    const size = widths.length - i === 7 ? 7 : 6;
    const value = PATTERNS.indexOf(widths.slice(i, i + size).join(''));
    assert.ok(value >= 0, 'unknown pattern');
    symbols.push(value);
    i += size;
  }
  assert.equal(symbols.at(-1), 106, 'stop symbol');
  const check = symbols.at(-2);
  const data = symbols.slice(0, -2);
  assert.equal(data.reduce((s, v, i) => s + v * (i || 1), 0) % 103, check, 'checksum');
  let set = { 103: 'A', 104: 'B', 105: 'C' }[data[0]];
  assert.ok(set, 'start symbol');
  let text = '';
  for (const v of data.slice(1)) {
    if (set === 'C' && v < 100) text += String(v).padStart(2, '0');
    else if (v === 99) set = 'C';
    else if (v === 100) set = 'B';
    else if (v === 101) set = 'A';
    else text += String.fromCharCode(set === 'A' && v >= 64 ? v - 64 : v + 32);
  }
  return text;
}

test('Code 128 pattern table is consistent', () => {
  assert.equal(PATTERNS.length, 107);
  assert.equal(new Set(PATTERNS).size, 107);
  PATTERNS.forEach((p, i) => assert.equal([...p].reduce((s, d) => s + Number(d), 0), i === 106 ? 13 : 11, `symbol ${i}`));
});

test('Code 128 start, checksum and stop', () => {
  // 104 + 48·1 + 42·2 + 42·3 + 17·4 + 18·5 + 19·6 + 35·7 = 879 → 879 mod 103 = 55
  assert.deepEqual(encodeCode128Symbols('PJJ123C'), [104, 48, 42, 42, 17, 18, 19, 35, 55, 106]);
  // digits use set C: (105 + 12 + 34·2) mod 103 = 82
  assert.deepEqual(encodeCode128Symbols('1234'), [105, 12, 34, 82, 106]);
  const bits = encodeCode128('A');
  assert.equal(bits.length, 3 * 11 + 13);
  assert.equal(bits[0], 1);
  assert.equal(bits.at(-1), 1);
});

test('Code 128 round-trips through set switching', () => {
  const samples = ['A-01', '00', '12345', '123456789012', 'AB123456CD', 'x1234', 'x12345', 'abc\tDEF', '\nabc', 'a\u007f1'];
  let seed = 7;
  const random = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  for (let i = 0; i < 400; i += 1) {
    samples.push(Array.from({ length: 1 + random(20) }, () => (
      random(3) ? String(random(10)) : String.fromCharCode(random(128))
    )).join(''));
  }
  for (const sample of samples) assert.equal(decode(encodeCode128(sample)), sample, JSON.stringify(sample));
});

test('Code 128 rejects empty and non-ASCII values', () => {
  setLocale('de');
  try {
    assert.throws(() => encodeCode128(''), /leer/);
    assert.throws(() => encodeCode128('Müller'), /nicht darstellbar/);
  } finally {
    setLocale('en');
  }
  assert.throws(() => encodeCode128(''), /empty/i);
  assert.throws(() => encodeCode128('Müller'), /cannot be encoded/i);
});

test('module sizes are integers, centred and flagged when below 1 px', () => {
  const box = { x: 10, y: 20, w: 240, h: 90 };
  const bar = layoutCode128(79, box, 10);
  assert.equal(bar.modulePx, 2);
  assert.equal(bar.background.x, 10 + Math.floor((240 - 99 * 2) / 2));
  assert.equal(bar.originX, bar.background.x + 20);
  assert.deepEqual([layoutCode128(230, box, 10).modulePx, layoutCode128(230, box, 10).isUnreadable], [0, true]);

  const qr = layoutQr(21, { x: 0, y: 0, w: 96, h: 100 }, 2);
  assert.equal(qr.modulePx, 3);
  assert.deepEqual(qr.background, { x: 10, y: 12, w: 75, h: 75 });
  assert.equal(layoutQr(21, { x: 0, y: 0, w: 24, h: 24 }, 2).isUnreadable, true);
});

test('code layout handles barcode text, empty values, tiny boxes and encode errors', () => {
  const el = { type: 'barcode', quietZoneModules: 10, showText: true };
  const box = { x: 0, y: 0, w: 240, h: 88 };
  const ok = layoutCode(el, 'A-01', box, 203);
  assert.ok(ok.rects.every((r) => [r.x, r.y, r.w, r.h].every(Number.isInteger)));
  assert.equal(ok.rects[0].h + ok.text.box.h, 88);
  assert.equal(ok.text.value, 'A-01');
  assert.equal(layoutCode(el, '', box, 203).isEmpty, true);
  assert.equal(layoutCode(el, 'A-01', { ...box, w: 50 }, 203).isUnreadable, true);
  assert.match(layoutCode(el, 'ß', box, 203).error, /ASCII|darstellbar|encoded/i);
  const qr = { type: 'qr', errorCorrection: 'H', quietZoneModules: 2 };
  assert.match(layoutCode(qr, 'x'.repeat(5000), box, 203, services.qrcodeLib).error, /QR/);
  assert.ok(layoutCode(qr, 'Grüße €', box, 203, services.qrcodeLib).rects.length > 0);
});

const textSpec = (over) => ({
  value: 'eins zwei drei vier', box: { x: 0, y: 0, w: 100, h: 50 }, dpi: 72, fontSizePt: 20,
  fontFamily: 'Arial', overflow: 'wrap', lineHeight: 1.2, ...over,
});

test('wrap breaks at spaces, then inside over-long words, and stops at the box height', () => {
  const r = layoutText(textSpec({}), fakeMeasurer);
  assert.deepEqual(r.lines.map((l) => l.text), ['eins zwei', 'drei vier']);
  const long = layoutText(textSpec({ value: 'abcdefghijklmno', box: { x: 0, y: 0, w: 50, h: 100 } }), fakeMeasurer);
  assert.deepEqual(long.lines.map((l) => l.text), ['abcde', 'fghij', 'klmno']);
  assert.equal(layoutText(textSpec({ box: { x: 0, y: 0, w: 100, h: 25 } }), fakeMeasurer).lines.length, 1);
});

test('clip keeps explicit lines only, warn flags overflow', () => {
  const clip = layoutText(textSpec({ overflow: 'clip', value: 'eins zwei drei vier\nfünf' }), fakeMeasurer);
  assert.equal(clip.lines.length, 2);
  assert.equal(clip.hasOverflow, false);
  assert.equal(clip.overflows, true);
  assert.equal(layoutText(textSpec({ overflow: 'warn', box: { x: 0, y: 0, w: 100, h: 25 } }), fakeMeasurer).hasOverflow, true);
  assert.equal(layoutText(textSpec({ overflow: 'warn' }), fakeMeasurer).hasOverflow, false);
});

test('shrink reduces in 0.5 pt steps until everything fits, not below 4 pt', () => {
  const r = layoutText(textSpec({ overflow: 'shrink', box: { x: 0, y: 0, w: 100, h: 25 } }), fakeMeasurer);
  assert.ok(r.fontSizePt < 20 && r.fontSizePt * 2 === Math.round(r.fontSizePt * 2));
  assert.equal(r.hasOverflow, false);
  assert.ok(r.lines.length * r.fontSizePx * 1.2 <= 25.5);
  const impossible = layoutText(textSpec({ overflow: 'shrink', box: { x: 0, y: 0, w: 10, h: 5 } }), fakeMeasurer);
  assert.equal(impossible.fontSizePt, 4);
  assert.equal(impossible.hasOverflow, true);
});

test('italic text uses the italic font for measurement and rendering', () => {
  const fonts = [];
  const measurer = {
    ...fakeMeasurer,
    width(text, font) {
      fonts.push(font);
      return fakeMeasurer.width(text, font);
    },
  };
  const layout = layoutText(textSpec({ fontStyle: 'italic' }), measurer);
  assert.match(layout.font, /^italic normal /);
  assert.ok(fonts.every((font) => font.startsWith('italic normal ')));
  assert.equal(layout.fontStyle, 'italic');
});

test('text transform is applied to resolved placeholder values before wrapping', () => {
  const template = createDefaultTemplate('50x30');
  template.elements = [{
    ...template.elements[0], value: '{{name}}', textTransform: 'uppercase', overflow: 'clip',
  }];
  const scene = buildScene(template, { name: 'straße' }, services);
  assert.equal(scene.items[0].value, 'straße');
  assert.equal(scene.items[0].text.lines[0].text, 'STRASSE');
  const lower = layoutText(textSpec({ value: 'ÄBC', textTransform: 'lowercase' }), fakeMeasurer);
  assert.equal(lower.lines[0].text, 'äbc');
});

test('letter spacing participates in wrapping and shrink measurement but zero is unchanged', () => {
  const plain = layoutText(textSpec({ value: 'eins zwei', overflow: 'clip' }), fakeMeasurer);
  const zero = layoutText(textSpec({ value: 'eins zwei', overflow: 'clip', letterSpacingMm: 0 }), fakeMeasurer);
  assert.equal(zero.lines[0].width, plain.lines[0].width);

  const spaced = layoutText(textSpec({
    value: 'eins zwei', overflow: 'wrap', box: { x: 0, y: 0, w: 41, h: 150 }, letterSpacingMm: 0.5,
  }), fakeMeasurer);
  assert.ok(spaced.lines.length > 2);
  assert.ok(spaced.lines.every((line) => line.width <= 41));

  const shrinkPlain = layoutText(textSpec({
    value: 'abcde', overflow: 'shrink', box: { x: 0, y: 0, w: 50, h: 40 },
  }), fakeMeasurer);
  const shrinkSpaced = layoutText(textSpec({
    value: 'abcde', overflow: 'shrink', box: { x: 0, y: 0, w: 50, h: 40 }, letterSpacingMm: 1,
  }), fakeMeasurer);
  assert.ok(shrinkSpaced.fontSizePt < shrinkPlain.fontSizePt);
});

test('SVG and print scene share underline and letter spacing formatting', () => {
  const template = createDefaultTemplate('50x30');
  template.elements = [{
    ...template.elements[0], value: 'A B', fontStyle: 'italic', underline: true, letterSpacingMm: 0.5,
  }];
  const scene = buildScene(template, {}, services);
  const originalDocument = globalThis.document;
  const makeNode = (tag) => ({
    tag, attributes: {}, children: [],
    setAttribute(name, value) { this.attributes[name] = String(value); },
    setAttributeNS(_namespace, name, value) { this.attributes[name] = String(value); },
    appendChild(child) { this.children.push(child); return child; },
  });
  globalThis.document = { createElementNS: (_namespace, tag) => makeNode(tag) };
  try {
    const root = makeNode('svg');
    renderScene(root, scene, template.label, 0);
    const text = root.children[1].children.find((node) => node.tag === 'text');
    assert.equal(text.attributes['font-style'], 'italic');
    assert.equal(text.attributes['text-decoration'], 'underline');
    assert.equal(text.attributes['letter-spacing'], `${scene.items[0].text.letterSpacingPx}px`);
  } finally {
    globalThis.document = originalDocument;
  }

  const calls = [];
  const ctx = {
    fillStyle: '#000000', letterSpacing: '0px',
    save() {}, restore() {}, beginPath() {}, rect() {}, clip() {},
    fillText: (...args) => calls.push(['fillText', ...args]),
    moveTo: (...args) => calls.push(['moveTo', ...args]),
    lineTo: (...args) => calls.push(['lineTo', ...args]),
    stroke: () => calls.push(['stroke']),
  };
  drawScene(ctx, scene);
  assert.match(ctx.font, /^italic bold /);
  assert.ok(calls.some(([name]) => name === 'stroke'));
  assert.ok(calls.some(([name, value]) => name === 'fillText' && value === 'A B'));
});

test('rectangle geometry follows strokeAlign and clamps the radius', () => {
  const el = { x: 10, y: 10, w: 20, h: 10, strokeWidthMm: 1, cornerRadiusMm: 2 };
  const at = (strokeAlign, extra) => rectGeometry({ ...el, strokeAlign, ...extra }, 254); // 10 px per mm
  assert.deepEqual(at('center'), { x: 100, y: 100, w: 200, h: 100, r: 20, sw: 10 });
  assert.deepEqual(at('inside'), { x: 105, y: 105, w: 190, h: 90, r: 15, sw: 10 });
  assert.deepEqual(at('outside'), { x: 95, y: 95, w: 210, h: 110, r: 25, sw: 10 });
  assert.equal(at('center', { cornerRadiusMm: 99 }).r, 50);
});

test('line patterns and ellipse geometry are shared by SVG and print canvas', () => {
  const template = createDefaultTemplate('50x30');
  template.elements = [
    { id: 'dashed-line', type: 'line', x1: 2, y1: 3, x2: 20, y2: 5, strokeWidthMm: 0.3, strokeColor: 'black', lineStyle: 'dashed' },
    {
      id: 'dotted-rect', type: 'rect', x: 4, y: 5, w: 12, h: 8,
      cornerRadiusMm: 1, strokeWidthMm: 0.35, strokeAlign: 'inside', strokeColor: 'black', fill: 'white', lineStyle: 'dotted',
    },
    {
      id: 'oval', type: 'ellipse', x: 20, y: 6, w: 14, h: 8,
      strokeWidthMm: 0.4, strokeAlign: 'inside', strokeColor: 'black', fill: 'black',
    },
    {
      id: 'circle', type: 'ellipse', x: 2, y: 14, w: 6, h: 6,
      strokeWidthMm: 0, strokeAlign: 'inside', strokeColor: 'black', fill: 'none',
    },
  ];
  const scene = buildScene(template, {}, services);
  assert.deepEqual(scene.items[0].line.dashArray, [8, 4]);
  assert.equal(scene.items[0].line.rect, null);
  assert.deepEqual(
    [scene.items[2].ellipse.rx, scene.items[2].ellipse.ry],
    [mmToPx(14 - 0.4, 203) / 2, mmToPx(8 - 0.4, 203) / 2],
  );

  const originalDocument = globalThis.document;
  const makeNode = (tag) => ({
    tag, attributes: {}, children: [],
    setAttribute(name, value) { this.attributes[name] = String(value); },
    setAttributeNS(_namespace, name, value) { this.attributes[name] = String(value); },
    appendChild(child) { this.children.push(child); return child; },
  });
  globalThis.document = { createElementNS: (_namespace, tag) => makeNode(tag) };
  try {
    const root = makeNode('svg');
    renderScene(root, scene, template.label, 0);
    const line = root.children[1].children[0];
    assert.equal(line.attributes['stroke-dasharray'], '8 4');
    const rectStroke = root.children[2].children.find((node) => node.attributes.stroke === '#000000');
    assert.equal(rectStroke.attributes['stroke-dasharray'], '1 3');
    assert.equal(rectStroke.attributes['stroke-linecap'], 'round');
    assert.equal(root.children[3].children.filter((node) => node.tag === 'ellipse').length, 2);
  } finally {
    globalThis.document = originalDocument;
  }

  const calls = [];
  const ctx = {
    save() {}, restore() {}, beginPath() {}, rect() {}, moveTo() {}, lineTo() {}, arcTo() {}, closePath() {},
    fill() { calls.push(['fill']); }, stroke() { calls.push(['stroke']); },
    fillRect() {}, setLineDash: (dash) => calls.push(['dash', [...dash]]),
    ellipse: (...args) => calls.push(['ellipse', ...args]),
  };
  drawScene(ctx, scene);
  assert.ok(calls.some(([kind, dash]) => kind === 'dash' && dash.join(' ') === '8 4'));
  assert.ok(calls.some(([kind, dash]) => kind === 'dash' && dash.join(' ') === '1 3'));
  assert.equal(calls.filter(([kind]) => kind === 'ellipse').length, 2);
});

test('scene reports missing fields, unreadable codes and text overflow', () => {
  const t = createDefaultTemplate('50x30');
  const scene = buildScene(t, { titel: 'T' }, services);
  assert.deepEqual(scene.missingFields, ['nr']);
  assert.ok(scene.warnings.includes('missingFields'));
  assert.equal(scene.items.find((i) => i.id === 'code').value, '');
  const long = buildScene(t, { titel: 'T', nr: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' }, services);
  assert.ok(long.warnings.includes('quietZone'));
});

test('scene resolves numbered series placeholders with the shared print context', () => {
  const t = createDefaultTemplate('50x30');
  t.elements = [{ ...t.elements[0], value: '{{_nr}}/{{_nr04}}/{{_gesamt}}/{{_datum}}/{{_monat}}/{{_jahr}}/{{missing}}' }];
  const scene = buildScene(t, {}, services, {
    nr: 2, total: 12, date: new Date(2025, 0, 7),
  });
  assert.equal(scene.items[0].value, '2/0002/12/07.01.2025/01/2025/2025/');
  assert.deepEqual(scene.missingFields, ['missing']);
});

test('rotated text with black background shares its transform and background between SVG and print', () => {
  const template = createDefaultTemplate('50x30');
  template.elements = [{
    ...template.elements[0],
    x: 0, y: 2, w: 10, h: 5, value: 'Rotiert', rotationDeg: 90,
    textColor: 'white', background: 'black', paddingMm: 1,
  }];
  template.elements.push({
    ...template.elements[0],
    id: 'multiline', x: 12, y: 2, w: 8, h: 6, value: 'Zwei\nZeilen',
    rotationDeg: 270, textColor: 'black', background: 'none',
  });
  const scene = buildScene(template, {}, services);
  const item = scene.items[0];
  assert.deepEqual(item.rotationCenter, { x: 40, y: 36 });
  assert.equal(item.text.fill, '#ffffff');
  assert.deepEqual(item.text.clip, item.box);
  assert.deepEqual(item.textBackground, { x: 4, y: 8, w: 84, h: 56, color: '#000000' });
  assert.equal(scene.items[1].textBackground, undefined);

  const originalDocument = globalThis.document;
  const makeNode = (tag) => ({
    tag, attributes: {}, children: [],
    setAttribute(name, value) { this.attributes[name] = String(value); },
    setAttributeNS(_namespace, name, value) { this.attributes[name] = String(value); },
    appendChild(child) { this.children.push(child); return child; },
  });
  globalThis.document = { createElementNS: (_namespace, tag) => makeNode(tag) };
  try {
    const root = makeNode('svg');
    renderScene(root, scene, template.label, 0);
    const group = root.children[1];
    assert.equal(group.attributes.transform, 'rotate(90 40 36)');
    assert.equal(group.children[0].attributes.fill, '#000000');
    const text = group.children.find((node) => node.tag === 'text');
    assert.equal(text.attributes.fill, '#ffffff');
    assert.equal(root.children[2].attributes.transform, 'rotate(270 128 40)');
  } finally {
    globalThis.document = originalDocument;
  }

  const calls = [];
  const ctx = {
    fillStyle: '#000000',
    save() {},
    restore() {},
    translate: (...args) => calls.push(['translate', ...args]),
    rotate: (angle) => calls.push(['rotate', angle]),
    fillRect: (...args) => calls.push(['fillRect', ctx.fillStyle, ...args]),
    beginPath() {},
    rect() {},
    clip() {},
    fillText: (value) => calls.push(['fillText', ctx.fillStyle, value]),
  };
  drawScene(ctx, scene);
  assert.deepEqual(calls.slice(0, 3), [
    ['translate', 40, 36],
    ['rotate', Math.PI / 2],
    ['translate', -40, -36],
  ]);
  assert.equal(calls.find((call) => call[0] === 'fillRect')[1], '#000000');
  assert.equal(calls.find((call) => call[0] === 'fillText')[1], '#ffffff');
  assert.ok(calls.some((call) => call[0] === 'rotate' && call[1] === (270 * Math.PI) / 180));
});

test('single-label and carrier rendering pass each series item context into the shared scene', () => {
  const template = createDefaultTemplate('50x30');
  template.elements = [{ ...template.elements[0], value: '{{_nr}}' }];
  const drawnValues = [];
  const createCanvas = (width, height) => {
    const ctx = {
      fillText: (value) => drawnValues.push(value),
      fillRect() {},
      beginPath() {},
      rect() {},
      clip() {},
      save() {},
      restore() {},
      translate() {},
      rotate() {},
      drawImage() {},
    };
    return { width, height, getContext: () => ctx };
  };
  const options = { binarize: false, services, createCanvas };
  const single = renderPrintCanvas(template, {}, null, 'top', {
    ...options, context: { nr: 2, total: 2, date: new Date(2025, 0, 7) },
  });
  assert.equal(single.scene.items[0].value, '2');

  renderCarrierCanvas(template, {
    slots: [
      { x: 0, y: 0, widthMm: 50, heightMm: 30, item: { data: {}, context: { nr: 1, total: 2, date: new Date(2025, 0, 7) } } },
      { x: 0, y: 0, widthMm: 50, heightMm: 30, item: { data: {}, context: { nr: 2, total: 2, date: new Date(2025, 0, 7) } } },
    ],
  }, null, 'top', options);
  assert.deepEqual(drawnValues, ['2', '1', '2']);
});

test('warning targets include every element carrying the requested warning', () => {
  const scene = {
    missingFields: ['code', 'serial'],
    items: [
      { id: 'text-1', type: 'text', warnings: ['missingFields', 'overflow'], missing: ['code'] },
      { id: 'text-2', type: 'text', warnings: ['missingFields'], missing: ['serial'] },
      { id: 'qr-1', type: 'qr', warnings: ['quietZone'], missing: [] },
      { id: 'barcode-1', type: 'barcode', warnings: ['encodeError'], missing: [] },
      { id: 'text-ok', type: 'text', warnings: [], missing: [] },
    ],
  };
  assert.deepEqual(warningElementIds(scene, 'missingFields'), ['text-1', 'text-2']);
  assert.deepEqual(warningElementIds(scene, 'overflow'), ['text-1']);
  assert.deepEqual(warningElementIds(scene, 'quietZone'), ['qr-1']);
  assert.deepEqual(warningElementIds(scene, 'encodeError'), ['barcode-1']);
});

test('sanitizeSvg accepts safe vector markup and normalizes viewBox', () => {
  const safe = '<svg viewBox="0 0 100 50"><defs><clipPath id="c"><rect x="0" y="0" width="50" height="50"/></clipPath></defs><g id="shape" clip-path="url(#c)" transform="translate(5 5)"><path d="M0 0 L40 40" stroke="#000" stroke-width="2" fill="none"/></g><use href="#shape" x="10" y="0"/></svg>';
  const result = sanitizeSvg(safe);
  assert.deepEqual(result.viewBox, { minX: 0, minY: 0, width: 100, height: 50 });
  assert.match(result.svgData, /xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(result.svgData, /viewBox="0 0 100 50"/);
  assert.match(result.svgData, /<use href="#shape"/);

  const bySize = sanitizeSvg('<svg width="40" height="20"><circle cx="10" cy="10" r="8" fill="#000"/></svg>');
  assert.deepEqual(bySize.viewBox, { minX: 0, minY: 0, width: 40, height: 20 });
});

test('sanitizeSvg rejects unsafe elements, attributes, references and limits', () => {
  const rejected = [
    ['<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>', /script/i],
    ['<svg viewBox="0 0 10 10"><foreignObject width="5" height="5"/></svg>', /foreignObject/i],
    ['<svg viewBox="0 0 10 10"><image href="https://example.test/a.png"/></svg>', /image|Rasterbilder/i],
    ['<svg viewBox="0 0 10 10"><style>path{fill:red}</style></svg>', /style/i],
    ['<svg viewBox="0 0 10 10"><text x="1" y="5">Hallo</text></svg>', /Pfade/i],
    ['<svg viewBox="0 0 10 10"><filter id="f"><feGaussianBlur/></filter></svg>', /filter/i],
    ['<svg viewBox="0 0 10 10"><animate attributeName="x" from="0" to="10"/></svg>', /Animation/i],
    ['<svg viewBox="0 0 10 10"><rect width="5" height="5" onclick="alert(1)"/></svg>', /Ereignisattribut/i],
    ['<svg viewBox="0 0 10 10"><rect width="5" height="5" style="fill:black"/></svg>', /style/i],
    ['<svg viewBox="0 0 10 10"><use href="https://evil.example/x.svg#a"/></svg>', /Unsicherer|Externe|lokale/i],
    ['<svg viewBox="0 0 10 10"><use href="#missing"/></svg>', /fehlende/i],
    ['<svg viewBox="0 0 10 10"><g id="a"><use href="#b"/></g><g id="b"><use href="#a"/></g></svg>', /Zyklische/i],
    ['<!DOCTYPE svg [<!ENTITY xxe "bad">]><svg viewBox="0 0 10 10"/>', /DOCTYPE/i],
    ['<svg viewBox="0 0 10 10"><rect width="5" height="5" transform="matrix(1 0 0 1 0 0)"/></svg>', /transform|matrix/i],
    ['<svg viewBox="0 0 0 10"><rect width="5" height="5"/></svg>', /größer als 0/i],
    [`<svg viewBox="0 0 ${MAX_SVG_VIEWBOX + 1} 10"><rect width="5" height="5"/></svg>`, /Limit/i],
    [`<svg viewBox="0 0 10 10"><!--${'a'.repeat(MAX_SVG_CHARS)}--></svg>`, /Limit/i],
    ['<svg><rect width="5" height="5"/></svg>', /viewBox/i],
  ];
  setLocale('de');
  try {
    for (const [markup, pattern] of rejected) {
      assert.throws(() => sanitizeSvg(markup), (e) => e instanceof SvgImportError && pattern.test(e.message), markup.slice(0, 60));
    }
  } finally {
    setLocale('en');
  }
});

test('isSvgFile accepts SVG and rejects raster image formats', () => {
  assert.equal(isSvgFile({ name: 'logo.svg', type: 'image/svg+xml' }), true);
  assert.equal(isSvgFile({ name: 'logo.SVG', type: '' }), true);
  for (const name of ['a.png', 'b.jpg', 'c.jpeg', 'd.gif', 'e.webp', 'f.bmp', 'g.tiff']) {
    assert.equal(isSvgFile({ name, type: '' }), false, name);
  }
  assert.equal(isSvgFile({ name: 'fake.svg', type: 'image/png' }), false);
});

test('binarizeSvgPixels applies deterministic 1-bit alpha and swaps only opaque pixels', () => {
  // pixel 0: alpha 0 -> stays transparent [0,0,0,0]
  // pixel 1: alpha 127 -> becomes transparent [0,0,0,0]
  // pixel 2: alpha 128 gray 127 -> opaque black [0,0,0,255]
  // pixel 3: alpha 255 gray 128 -> opaque white [255,255,255,255]
  const data = new Uint8ClampedArray([
    255, 255, 255, 0,
    0, 0, 0, 127,
    127, 127, 127, 128,
    128, 128, 128, 255,
  ]);
  binarizeSvgPixels(data, 128, false);
  assert.deepEqual([...data.slice(0, 4)], [0, 0, 0, 0]);
  assert.deepEqual([...data.slice(4, 8)], [0, 0, 0, 0]);
  assert.deepEqual([...data.slice(8, 12)], [0, 0, 0, 255]);
  assert.deepEqual([...data.slice(12, 16)], [255, 255, 255, 255]);

  // invert=true swaps opaque black/white only; transparent pixels remain transparent.
  const inverted = new Uint8ClampedArray([
    255, 255, 255, 127,
    0, 0, 0, 255,
    255, 255, 255, 128,
  ]);
  binarizeSvgPixels(inverted, 128, true);
  assert.deepEqual([...inverted.slice(0, 4)], [0, 0, 0, 0]);
  assert.deepEqual([...inverted.slice(4, 8)], [255, 255, 255, 255]);
  assert.deepEqual([...inverted.slice(8, 12)], [0, 0, 0, 255]);
});

test('svgRasterSize caps longest edge at 600 px and caches shared raster entries', async () => {
  clearSvgRasterCache();
  assert.deepEqual(svgRasterSize(20, 10, 203), { width: 160, height: 80 });
  const big = svgRasterSize(120, 60, 300);
  assert.equal(Math.max(big.width, big.height), SVG_RASTER_MAX_PX);
  assert.deepEqual(big, { width: 600, height: 300 });

  let calls = 0;
  const fakeRasterizer = async () => {
    calls += 1;
    return { canvas: { tag: 'canvas' }, dataUrl: 'data:image/png;base64,AA==', width: 80, height: 80 };
  };
  const spec = { svgData: '<svg viewBox="0 0 10 10"/>', width: 80, height: 80, threshold: 128, invert: false };
  const first = await ensureSvgRaster(spec, fakeRasterizer);
  const second = await ensureSvgRaster(spec, fakeRasterizer);
  assert.equal(calls, 1);
  assert.equal(first, second);
});

test('symbol library contains 20-40 unique symbols that all pass sanitizeSvg', () => {
  assert.ok(SYMBOL_LIBRARY.length >= 20 && SYMBOL_LIBRARY.length <= 40, `count=${SYMBOL_LIBRARY.length}`);
  assert.equal(new Set(SYMBOL_LIBRARY.map((s) => s.id)).size, SYMBOL_LIBRARY.length);
  for (const symbol of SYMBOL_LIBRARY) {
    const clean = sanitizeSvg(symbol.svgData);
    assert.deepEqual(clean.viewBox, { minX: 0, minY: 0, width: 24, height: 24 }, symbol.id);
  }
  assert.ok(searchSymbols('warn', 'de').length >= 1);
  assert.ok(searchSymbols('warning', 'en').length >= 1);
  assert.equal(searchSymbols('', 'en').length, SYMBOL_LIBRARY.length);
  assert.equal(searchSymbols('nichtvorhandenxyz', 'de').length, 0);
});

test('rotated text background clamps against rotated label edges', () => {
  const template = createDefaultTemplate('50x30');
  template.elements = [{
    ...template.elements[0],
    x: 2, y: 12, w: 30, h: 6, rotationDeg: 90,
    textColor: 'white', background: 'black', paddingMm: 2,
  }];
  const scene = buildScene(template, {}, services);
  assert.deepEqual(scene.items[0].textBackground, { x: 16, y: 80, w: 240, h: 80, color: '#000000' });
});

test('white strokes render independently over black fills for lines, rects and ellipses', () => {
  const template = createDefaultTemplate('50x30');
  template.elements = [
    { id: 'wline', type: 'line', x1: 2, y1: 4, x2: 20, y2: 4, strokeWidthMm: 0.5, strokeColor: 'white', lineStyle: 'solid' },
    {
      id: 'wrect', type: 'rect', x: 2, y: 6, w: 12, h: 8,
      cornerRadiusMm: 0, strokeWidthMm: 0.5, strokeAlign: 'inside', strokeColor: 'white', fill: 'black', lineStyle: 'solid',
    },
    {
      id: 'wellipse', type: 'ellipse', x: 18, y: 6, w: 12, h: 8,
      strokeWidthMm: 0.5, strokeAlign: 'inside', strokeColor: 'white', fill: 'black', lineStyle: 'solid',
    },
    {
      id: 'utext', type: 'text', x: 2, y: 18, w: 20, h: 8, value: 'Hi',
      fontSizePt: 10, fontFamily: 'Arial', fontWeight: 'normal', fontStyle: 'normal',
      underline: true, textTransform: 'none', letterSpacingMm: 0, align: 'left',
      lineHeight: 1.2, overflow: 'clip', textColor: 'black', background: 'white', paddingMm: 0.5,
    },
  ];
  const scene = buildScene(template, {}, services);
  assert.equal(scene.items[0].line.color, '#ffffff');
  assert.equal(scene.items[1].strokeColor, '#ffffff');
  assert.equal(scene.items[2].strokeColor, '#ffffff');
  assert.equal(scene.items[3].text.fill, '#000000');
  assert.equal(scene.items[3].textBackground.color, '#ffffff');

  const originalDocument = globalThis.document;
  const makeNode = (tag) => ({
    tag, attributes: {}, children: [],
    setAttribute(name, value) { this.attributes[name] = String(value); },
    setAttributeNS(_ns, name, value) { this.attributes[name] = String(value); },
    appendChild(child) { this.children.push(child); return child; },
  });
  globalThis.document = { createElementNS: (_ns, tag) => makeNode(tag) };
  try {
    const root = makeNode('svg');
    renderScene(root, scene, template.label, 0);
    const lineNode = root.children[1].children[0];
    assert.equal(lineNode.attributes.fill, '#ffffff');
    const rectChildren = root.children[2].children;
    assert.equal(rectChildren.length, 2);
    assert.equal(rectChildren[0].attributes.fill, '#000000');
    assert.equal(rectChildren[1].attributes.fill, '#ffffff');
    assert.equal(rectChildren[1].attributes['fill-rule'], 'evenodd');
    const ellipseChildren = root.children[3].children;
    assert.equal(ellipseChildren.length, 2);
    assert.equal(ellipseChildren[0].attributes.fill, '#000000');
    assert.equal(ellipseChildren[1].attributes.stroke, '#ffffff');
    const textGroup = root.children[4].children;
    assert.equal(textGroup[0].attributes.fill, '#ffffff');
    const textEl = textGroup.find((n) => n.tag === 'text');
    assert.equal(textEl.attributes.fill, '#000000');
    assert.equal(textEl.attributes['text-decoration'], 'underline');
  } finally {
    globalThis.document = originalDocument;
  }

  const ops = [];
  const ctx = {
    fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, letterSpacing: '0px',
    save() {}, restore() {}, beginPath() {}, rect() {}, clip() {}, moveTo() {}, lineTo() {}, closePath() {},
    setLineDash() {}, ellipse() {},
    fill() { ops.push(['fill', this.fillStyle]); },
    stroke() { ops.push(['stroke', this.strokeStyle]); },
    fillRect() { ops.push(['fillRect', this.fillStyle]); },
    fillText() { ops.push(['fillText', this.fillStyle]); },
  };
  drawScene(ctx, scene);
  assert.ok(ops.some(([k, c]) => k === 'fillRect' && c === '#ffffff'));
  assert.ok(ops.some(([k, c]) => k === 'fill' && c === '#000000'));
  assert.ok(ops.some(([k, c]) => k === 'fill' && c === '#ffffff'));
  assert.ok(ops.some(([k, c]) => k === 'stroke' && c === '#ffffff'));
  assert.ok(ops.some(([k, c]) => k === 'fillText' && c === '#000000'));
  assert.ok(ops.some(([k, c]) => k === 'stroke' && c === '#000000'));
});

test('ensureTemplateSvgRasters throws on raster failure, records error and retries successfully', async () => {
  clearSvgRasterCache();
  const template = createDefaultTemplate('50x30');
  const svgEl = {
    id: 'bad-svg', name: 'Logo', type: 'svg', x: 1, y: 1, w: 10, h: 10,
    svgData: '<svg viewBox="0 0 10 10"><rect width="10" height="10"/></svg>',
    mode: 'threshold', threshold: 128, invert: false, background: 'none',
    groupId: null, locked: false, rotationDeg: 0,
  };
  template.elements = [svgEl];
  const spec = { svgData: svgEl.svgData, width: 80, height: 80, threshold: 128, invert: false };

  await assert.rejects(
    () => ensureTemplateSvgRasters(template, async () => { throw new Error('boom'); }),
    /Logo.*boom/,
  );
  assert.equal(getSvgRasterError(spec), 'boom');

  const scene = buildScene(template, {}, services);
  assert.equal(scene.items[0].svg.background, 'none');
  assert.equal(scene.items[0].svg.error, 'boom');
  assert.ok(scene.warnings.includes('svgError'));
  assert.deepEqual(warningElementIds(scene, 'svgError'), ['bad-svg']);

  // Retry succeeds and clears cached error.
  await ensureTemplateSvgRasters(template, async () => ({
    canvas: { tag: 'canvas' }, dataUrl: 'data:image/png;base64,AA==', width: 80, height: 80,
  }));
  assert.equal(getSvgRasterError(spec), null);
});

test('ellipse lineStyle renders consistently in SVG and print canvas', () => {
  const template = createDefaultTemplate('50x30');
  template.elements = [{
    id: 'oval', type: 'ellipse', groupId: null, locked: false, rotationDeg: 0, name: '',
    x: 4, y: 4, w: 20, h: 12, strokeWidthMm: 0.5, strokeAlign: 'inside', fill: 'none', lineStyle: 'dashed',
  }];
  const scene = buildScene(template, {}, services);
  assert.equal(scene.items[0].lineStyle, 'dashed');

  const originalDocument = globalThis.document;
  const makeNode = (tag) => ({
    tag, attributes: {}, children: [],
    setAttribute(name, value) { this.attributes[name] = String(value); },
    setAttributeNS(_ns, name, value) { this.attributes[name] = String(value); },
    appendChild(child) { this.children.push(child); return child; },
  });
  globalThis.document = { createElementNS: (_ns, tag) => makeNode(tag) };
  try {
    const root = makeNode('svg');
    renderScene(root, scene, template.label, 0);
    const ellipse = root.children[1].children[0];
    assert.equal(ellipse.attributes['stroke-dasharray'], '8 4');
    assert.equal(ellipse.attributes['stroke-linecap'], 'butt');
  } finally {
    globalThis.document = originalDocument;
  }

  let dash = null;
  let lineCap = null;
  const ctx = {
    save() {},
    restore() {},
    beginPath() {},
    ellipse() {},
    stroke() {},
    fill() {},
    fillRect() {},
    setLineDash(value) { dash = value; },
    set lineCap(value) { lineCap = value; },
    get lineCap() { return lineCap; },
  };
  drawScene(ctx, scene);
  assert.deepEqual(dash, [8, 4]);
  assert.equal(lineCap, 'butt');
});

test('word wrapping keeps combining grapheme clusters intact when breaking long tokens', () => {
  const token = 'e\u0301'.repeat(6);
  const layout = layoutText({
    value: token,
    box: { x: 0, y: 0, w: 48, h: 400 },
    dpi: 203,
    fontSizePt: 10,
    fontFamily: 'Arial',
    fontWeight: 'normal',
    lineHeight: 1.2,
    overflow: 'wrap',
  }, fakeMeasurer);
  assert.ok(layout.lines.length >= 2);
  for (const line of layout.lines) {
    assert.ok(!line.text.startsWith('\u0301'), `orphaned combining mark in "${line.text}"`);
  }
  assert.equal(layout.lines.map((line) => line.text).join(''), token);
});

test('firstContextByIndex keeps the first numbered print context for records with copies > 1', () => {
  const map = firstContextByIndex([
    { index: 0, context: { nr: 1, total: 5 } },
    { index: 0, context: { nr: 2, total: 5 } },
    { index: 0, context: { nr: 3, total: 5 } },
    { index: 1, context: { nr: 4, total: 5 } },
    { index: 1, context: { nr: 5, total: 5 } },
  ]);
  assert.equal(map.get(0).nr, 1);
  assert.equal(map.get(1).nr, 4);
});

test('ruler ticks match label DPI and adapt spacing to zoom and compact viewports', () => {
  const fit = buildRulerTicks(50, 203, 1, { compact: false });
  assert.equal(fit.lengthPx, mmToPx(50, 203));
  assert.equal(fit.ticks[0].mm, 0);
  assert.equal(fit.ticks[0].px, 0);
  assert.equal(fit.ticks.at(-1).mm, 50);
  assert.equal(fit.ticks.at(-1).px, mmToPx(50, 203));

  const zoomedIn = chooseRulerSteps(mmToPx(1, 203) * 4);
  const zoomedOut = chooseRulerSteps(mmToPx(1, 203) * 0.4);
  assert.ok(zoomedIn.majorMm < zoomedOut.majorMm);

  const compact = chooseRulerSteps(mmToPx(1, 203) * 1, { compact: true });
  const large = buildRulerTicks(400, 203, 0.25, { compact: false });
  assert.ok(compact.majorMm >= 1);
  assert.ok(large.ticks.filter((t) => t.label).length <= 25);
});
