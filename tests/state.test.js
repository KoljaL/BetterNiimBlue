import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createStore, nudge, movableIds, duplicateElements, groupElements, expandGroups, reorderElements,
  loadCalibration, saveCalibration, loadBluetoothDevice, saveBluetoothDevice, clearBluetoothDevice, HISTORY_LIMIT,
  normalizeSettings,
} from '../src/state.js';
import { createDefaultTemplate } from '../src/model/schema.js';
import { snapAxis, resizeBox } from '../src/ui/editorCanvas.js';
import { binarizePixels, applyCalibration } from '../src/render/printCanvas.js';
import { memoryStorage } from './helpers.js';

test('undo/redo, coalesced typing and history limit', () => {
  const store = createStore({ storage: memoryStorage() });
  const title = () => store.state.template.elements[0].value;
  for (const value of ['a', 'ab', 'abc']) {
    store.update((t) => { t.elements[0].value = value; }, { coalesce: 'title:value' });
  }
  store.undo();
  assert.equal(title(), '{{titel}}');
  store.redo();
  assert.equal(title(), 'abc');
  for (let i = 0; i < HISTORY_LIMIT + 10; i += 1) store.update((t) => { t.elements[0].x = i; });
  let steps = 0;
  while (store.undo()) steps += 1;
  assert.equal(steps, HISTORY_LIMIT);
});

test('a drag transaction is one undo step and can be cancelled', () => {
  const store = createStore({ storage: memoryStorage() });
  const x = () => store.state.template.elements[0].x;
  const start = x();
  store.beginTransaction();
  store.preview((t) => { t.elements[0].x = 5; });
  store.preview((t) => { t.elements[0].x = 7; });
  store.endTransaction();
  assert.equal(x(), 7);
  store.undo();
  assert.equal(x(), start);
  assert.equal(store.canUndo(), false);
  store.beginTransaction();
  store.preview((t) => { t.elements[0].x = 9; });
  store.endTransaction({ cancel: true });
  assert.equal(x(), start);
});

test('template and records persist; a corrupt template falls back to the preset', () => {
  const storage = memoryStorage();
  const store = createStore({ storage });
  store.update((t) => { t.label.widthMm = 45; });
  store.setRecords([{ titel: 'x' }]);
  const reloaded = createStore({ storage });
  assert.equal(reloaded.state.template.label.widthMm, 45);
  assert.deepEqual(reloaded.state.records, [{ titel: 'x' }]);
  const broken = createStore({ storage: memoryStorage({ 'bnb.template': '{"version":1}' }) });
  assert.ok(broken.state.loadError);
  assert.equal(broken.state.template.label.widthMm, 50);
});

test('locked elements stay put and groups with a locked member do not split', () => {
  const t = createDefaultTemplate();
  assert.deepEqual(movableIds(t, ['border', 'title']), ['title']);
  groupElements(t, ['border', 'title']);
  assert.deepEqual(expandGroups(t, ['title']).sort(), ['border', 'title']);
  assert.equal(nudge(t, ['border', 'title'], 1, 0), 0);
  assert.equal(nudge(t, ['divider'], 0.1, 0), 1);
  assert.equal(t.elements.find((e) => e.id === 'divider').x1, 2.6);
});

test('duplicates get new ids and a new common group', () => {
  const t = createDefaultTemplate();
  const groupId = groupElements(t, ['title', 'divider']);
  const ids = duplicateElements(t, ['title', 'divider']);
  const copies = t.elements.filter((e) => ids.includes(e.id));
  assert.equal(new Set(t.elements.map((e) => e.id)).size, t.elements.length);
  assert.equal(copies[0].groupId, copies[1].groupId);
  assert.notEqual(copies[0].groupId, groupId);
});

test('reordering keeps the relative order of the selection', () => {
  const t = createDefaultTemplate();
  const order = () => t.elements.map((e) => e.id);
  reorderElements(t, ['title', 'border'], 1);
  assert.deepEqual(order(), ['divider', 'title', 'border', 'code', 'ean']);
  reorderElements(t, ['code'], -1, true);
  assert.equal(order()[0], 'code');
});

test('calibration is stored per printer model and label size', () => {
  const storage = memoryStorage();
  const label = { widthMm: 50, heightMm: 30 };
  saveCalibration(storage, 'B1', label, { offsetXMm: 1.5, offsetYMm: 0, rotationDeg: 0, scaleX: 1, scaleY: 1 });
  assert.equal(loadCalibration(storage, 'B1', label).offsetXMm, 1.5);
  assert.equal(loadCalibration(storage, 'B21', label).offsetXMm, 0);
  assert.ok([...storage.map.keys()].includes('bnb.cal.B1.50x30'));
});

test('tooltip settings default, normalize and persist', () => {
  assert.deepEqual(normalizeSettings({ tooltipDelayMs: -1, tooltipsEnabled: 'yes' }), {
    gridMm: 0.5,
    smartGuides: true,
    preset: '50x30',
    btAutoConnect: false,
    tooltipsEnabled: true,
    tooltipDelayMs: 500,
  });
  assert.equal(normalizeSettings({ tooltipDelayMs: 2000 }).tooltipDelayMs, 2000);
  assert.equal(normalizeSettings({ tooltipDelayMs: 2001 }).tooltipDelayMs, 500);

  const storage = memoryStorage();
  const store = createStore({ storage });
  store.setSettings({ tooltipsEnabled: false, tooltipDelayMs: 0 });
  assert.deepEqual(createStore({ storage }).state.settings, {
    gridMm: 0.5,
    smartGuides: true,
    preset: '50x30',
    btAutoConnect: false,
    tooltipsEnabled: false,
    tooltipDelayMs: 0,
  });
});

test('btAutoConnect setting and paired Bluetooth device persist in storage', () => {
  const storage = memoryStorage();
  const store = createStore({ storage });
  assert.equal(store.state.settings.btAutoConnect, false);
  store.setSettings({ btAutoConnect: true });
  saveBluetoothDevice(storage, { id: 'ble-b1-01', name: 'B1-H123' });

  const reloaded = createStore({ storage });
  assert.equal(reloaded.state.settings.btAutoConnect, true);
  assert.deepEqual(loadBluetoothDevice(storage), { id: 'ble-b1-01', name: 'B1-H123' });

  clearBluetoothDevice(storage);
  assert.equal(loadBluetoothDevice(storage), null);
});

test('pure offsets use an integer translation, rotation a matrix', () => {
  const calls = [];
  const ctx = new Proxy({}, { get: (_, name) => (...args) => calls.push([name, ...args]) });
  applyCalibration(ctx, { offsetXMm: 0.3, offsetYMm: -1 }, 203, 400, 240);
  assert.deepEqual(calls, [['translate', 2, -8]]);
  calls.length = 0;
  applyCalibration(ctx, { rotationDeg: 180 }, 203, 400, 240);
  assert.deepEqual(calls.map((c) => c[0]), ['translate', 'rotate', 'scale', 'translate']);
});

test('binarisation uses the luminance threshold', () => {
  const data = new Uint8ClampedArray([127, 127, 127, 255, 128, 128, 128, 255, 255, 0, 0, 255]);
  binarizePixels(data, 128);
  assert.deepEqual([data[0], data[4], data[8]], [0, 255, 0]);
});

test('snapping prefers guides over the grid and resize keeps a minimum size', () => {
  assert.deepEqual(snapAxis([9.8, 14.8], [15], 0.5, 1), { delta: 15 - 14.8, guide: 15 });
  assert.equal(snapAxis([9.8], [20], 0.5, 1).delta.toFixed(2), '0.20');
  assert.deepEqual(snapAxis([9.8], [20], -1, 0), { delta: 0, guide: null });
  const same = (v) => v;
  assert.deepEqual(resizeBox({ x: 10, y: 10, w: 5, h: 5 }, 'nw', 20, 20, same, same), { x: 14, y: 14, w: 1, h: 1 });
});
