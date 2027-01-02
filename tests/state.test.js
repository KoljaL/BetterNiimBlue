import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createStore, getBounds, nudge, movableIds, copyElements, duplicateElements, pasteElements, groupElements, expandGroups, reorderElements,
  alignElements, centerOnLabel, distributeElements, elementsIntersectingBounds, fitElementsToMargins, makeQrSquare,
  loadCalibration, saveCalibration, loadBluetoothDevice, saveBluetoothDevice, clearBluetoothDevice, HISTORY_LIMIT,
  normalizeSettings, USER_TEMPLATES_KEY, RECENT_DRAFTS_KEY, RECENT_DRAFTS_LIMIT,
  loadUserTemplates, saveUserTemplates, upsertUserTemplate, renameUserTemplate, deleteUserTemplate,
  makeUniqueTemplateName, loadRecentDrafts, saveRecentDrafts, upsertRecentDraft,
  removeDraftsForTemplate, countModifiedDraftsForTemplate, renameDraftsForTemplate, resolveRecentDraft,
  exportLocalStorage, clearLocalStorage,
} from '../src/state.js';
import { createDefaultTemplate, createElement } from '../src/model/schema.js';
import { snapAxis, resizeBox } from '../src/ui/editorCanvas.js';
import { binarizePixels, applyCalibration } from '../src/render/printCanvas.js';
import { memoryStorage, createXmlDomParser } from './helpers.js';

globalThis.DOMParser = createXmlDomParser();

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
  const brokenStorage = memoryStorage({
    'bnb.template': '{"version":3}',
    'bnb.activeDraft': JSON.stringify({ source: { kind: 'user', templateId: 'old' }, name: 'Old', dirty: true }),
  });
  const broken = createStore({ storage: brokenStorage });
  assert.ok(broken.state.loadError);
  assert.equal(broken.state.template.label.widthMm, 50);
  assert.equal(broken.isDirtySinceExplicitSave, false);
  assert.equal(broken.activeDraftMeta.source.kind, 'free');
  // Subsequent reload does not repeat the error for the already-cleared invalid template.
  const nextReload = createStore({ storage: brokenStorage });
  assert.equal(nextReload.state.loadError, null);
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

test('clipboard snapshots paste deleted grouped sources with fresh unlocked IDs and increasing offsets', () => {
  const t = createDefaultTemplate();
  t.elements = [
    { id: 'first', type: 'rect', x: 1, y: 2, w: 3, h: 4, locked: true, groupId: 'old-group' },
    { id: 'second', type: 'text', x: 5, y: 6, w: 7, h: 8, value: 'copied', groupId: 'old-group' },
  ];
  const clipboard = copyElements(t, ['first', 'second']);
  t.elements = [];

  const firstIds = pasteElements(t, clipboard);
  const firstCopies = t.elements.filter((element) => firstIds.includes(element.id));
  assert.equal(firstIds.length, 2);
  assert.equal(new Set(firstIds).size, 2);
  assert.deepEqual(firstCopies.map((element) => [element.x, element.y]), [[3, 4], [7, 8]]);
  assert.ok(firstCopies.every((element) => element.locked === false));
  assert.equal(firstCopies[0].groupId, firstCopies[1].groupId);
  assert.notEqual(firstCopies[0].groupId, 'old-group');
  assert.deepEqual(clipboard.map((element) => element.id), ['first', 'second']);

  const secondIds = pasteElements(t, clipboard, 4);
  const secondCopies = t.elements.filter((element) => secondIds.includes(element.id));
  assert.ok(secondIds.every((id) => !firstIds.includes(id)));
  assert.deepEqual(secondCopies.map((element) => [element.x, element.y]), [[5, 6], [9, 10]]);
  assert.notEqual(secondCopies[0].groupId, firstCopies[0].groupId);
  assert.deepEqual(pasteElements(t, []), []);
});

test('pasting is one undo step and selecting pasted elements is not a document change', () => {
  const store = createStore({ storage: memoryStorage() });
  const initialElements = structuredClone(store.state.template.elements);
  const clipboard = copyElements(store.state.template, ['title']);
  let pastedIds;

  store.update((template) => { pastedIds = pasteElements(template, clipboard); });
  store.select(pastedIds);
  assert.equal(store.state.template.elements.length, initialElements.length + 1);
  assert.deepEqual(store.state.selectedIds, pastedIds);
  assert.equal(store.canUndo(), true);

  store.undo();
  assert.deepEqual(store.state.template.elements, initialElements);
  assert.equal(store.canUndo(), false);
});

test('reordering keeps the relative order of the selection', () => {
  const t = createDefaultTemplate();
  const order = () => t.elements.map((e) => e.id);
  reorderElements(t, ['title', 'border'], 1);
  assert.deepEqual(order(), ['divider', 'title', 'border', 'code', 'ean']);
  reorderElements(t, ['code'], -1, true);
  assert.equal(order()[0], 'code');
});

test('layer selection does not enter history and lock changes are undoable', () => {
  const store = createStore({ storage: memoryStorage() });
  store.select(['title']);
  assert.equal(store.canUndo(), false);

  store.update((t) => { t.elements.find((el) => el.id === 'title').locked = true; });
  assert.equal(store.state.template.elements.find((el) => el.id === 'title').locked, true);
  assert.deepEqual(store.state.selectedIds, ['title']);
  assert.equal(store.canUndo(), true);

  store.undo();
  assert.equal(store.state.template.elements.find((el) => el.id === 'title').locked, false);
  assert.deepEqual(store.state.selectedIds, ['title']);
  store.redo();
  assert.equal(store.state.template.elements.find((el) => el.id === 'title').locked, true);
});

test('single-element alignment uses label margins and label center', () => {
  const t = createDefaultTemplate();
  t.elements = [{ id: 'box', type: 'rect', x: 10.123, y: 8.456, w: 6, h: 4 }];
  t.label.widthMm = 50;
  t.label.heightMm = 30;
  t.label.marginsMm = { top: 2, right: 3, bottom: 4, left: 5 };

  alignElements(t, ['box'], 'left');
  assert.equal(t.elements[0].x, 5);
  assert.equal(t.elements[0].y, 8.456);
  alignElements(t, ['box'], 'right');
  assert.equal(t.elements[0].x, 41);
  alignElements(t, ['box'], 'top');
  assert.equal(t.elements[0].y, 2);
  assert.equal(t.elements[0].x, 41);
  alignElements(t, ['box'], 'bottom');
  assert.equal(t.elements[0].y, 22);
  alignElements(t, ['box'], 'centerX');
  assert.equal(t.elements[0].x, 22);
  alignElements(t, ['box'], 'centerY');
  assert.equal(t.elements[0].y, 13);
  centerOnLabel(t, ['box'], 'both');
  assert.deepEqual([t.elements[0].x, t.elements[0].y], [22, 13]);
});

test('multi-element alignment uses shared bounds and moves lines geometrically', () => {
  const t = createDefaultTemplate();
  t.elements = [
    { id: 'rect', type: 'rect', x: 4, y: 5, w: 6, h: 4 },
    { id: 'text', type: 'text', x: 7, y: 9, w: 5, h: 3, value: 'x' },
    { id: 'line', type: 'line', x1: 20, y1: 16, x2: 10, y2: 10 },
  ];
  alignElements(t, ['rect', 'line'], 'left');
  assert.deepEqual([t.elements[0].x, t.elements[2].x1, t.elements[2].x2], [4, 14, 4]);
  alignElements(t, ['rect', 'text', 'line'], 'left');
  assert.equal(t.elements[1].x, 4);
  const stable = structuredClone(t.elements);
  alignElements(t, ['rect', 'text', 'line'], 'left');
  assert.deepEqual(t.elements, stable);
  alignElements(t, ['rect', 'text', 'line'], 'right');
  assert.deepEqual([
    t.elements[0].x + t.elements[0].w,
    t.elements[1].x + t.elements[1].w,
    Math.max(t.elements[2].x1, t.elements[2].x2),
  ], [14, 14, 14]);
  alignElements(t, ['rect', 'text', 'line'], 'centerY');
  const centerY = t.elements[0].y + t.elements[0].h / 2;
  assert.equal(t.elements[1].y + t.elements[1].h / 2, centerY);
  assert.equal((Math.min(t.elements[2].y1, t.elements[2].y2) + Math.max(t.elements[2].y1, t.elements[2].y2)) / 2, centerY);
});

test('alignment ignores locked elements and remains one undo step without changing selection', () => {
  const store = createStore({ storage: memoryStorage() });
  store.state.template.elements = [
    { id: 'a', type: 'rect', x: 4, y: 5, w: 2, h: 2 },
    { id: 'b', type: 'rect', x: 12, y: 9, w: 2, h: 2 },
    { id: 'locked', type: 'rect', x: 20, y: 20, w: 2, h: 2, locked: true },
  ];
  store.select(['a', 'b', 'locked']);
  store.update((t) => alignElements(t, ['a', 'b', 'locked'], 'top'));
  assert.deepEqual(store.state.selectedIds, ['a', 'b', 'locked']);
  assert.equal(store.state.template.elements[2].y, 20);
  store.undo();
  assert.deepEqual(store.state.template.elements.slice(0, 2).map((el) => el.y), [5, 9]);
  assert.equal(store.canUndo(), false);
});

test('distribution spaces centers evenly, keeps endpoints and translates full lines', () => {
  const t = createDefaultTemplate();
  t.elements = [
    { id: 'first', type: 'rect', x: 0, y: 0, w: 2, h: 2 },
    { id: 'middle', type: 'line', x1: 8, y1: 2, x2: 10, y2: 4 },
    { id: 'last', type: 'rect', x: 22, y: 6, w: 2, h: 2 },
    { id: 'locked', type: 'rect', x: 100, y: 100, w: 2, h: 2, locked: true },
  ];
  assert.equal(distributeElements(t, ['first', 'middle', 'last', 'locked'], 'x'), 3);
  assert.deepEqual([t.elements[0].x, t.elements[1].x1, t.elements[1].x2, t.elements[2].x], [0, 11, 13, 22]);
  assert.equal((t.elements[1].x1 + t.elements[1].x2) / 2, 12);
  assert.equal(distributeElements(t, ['first', 'middle', 'last', 'locked'], 'y'), 3);
  assert.equal((t.elements[1].y1 + t.elements[1].y2) / 2, 4);
  assert.deepEqual([t.elements[1].y1, t.elements[1].y2], [3, 5]);
  assert.deepEqual([t.elements[0].y, t.elements[2].y], [0, 6]);
  assert.deepEqual([t.elements[3].x, t.elements[3].y], [100, 100]);
  assert.equal(distributeElements(t, ['first', 'middle'], 'x'), 0);
});

test('marquee bounds select intersecting boxes and lines, including locked elements', () => {
  const t = createDefaultTemplate();
  t.elements = [
    { id: 'box', type: 'rect', x: 4, y: 4, w: 2, h: 2 },
    { id: 'line', type: 'line', x1: 8, y1: 4, x2: 8, y2: 10 },
    { id: 'locked', type: 'rect', x: 9, y: 9, w: 2, h: 2, locked: true },
    { id: 'outside', type: 'rect', x: 12, y: 12, w: 2, h: 2 },
  ];
  assert.deepEqual(elementsIntersectingBounds(t, { x: 10, y: 10, w: -5, h: -5 }), ['box', 'line', 'locked']);
});

test('fit actions use label margins for boxes and lines and skip locked elements', () => {
  const t = createDefaultTemplate();
  t.label.widthMm = 50;
  t.label.heightMm = 30;
  t.label.marginsMm = { top: 2, right: 3, bottom: 4, left: 5 };
  t.elements = [
    { id: 'box', type: 'rect', x: 10, y: 8, w: 4, h: 3 },
    { id: 'line', type: 'line', x1: 11, y1: 7, x2: 14, y2: 12 },
    { id: 'locked', type: 'rect', x: 20, y: 20, w: 3, h: 3, locked: true },
  ];
  assert.equal(fitElementsToMargins(t, ['box', 'line', 'locked'], 'x'), 2);
  assert.deepEqual([t.elements[0].x, t.elements[0].w], [5, 42]);
  assert.deepEqual([t.elements[1].x1, t.elements[1].x2], [5, 47]);
  assert.deepEqual([t.elements[2].x, t.elements[2].w], [20, 3]);
  assert.equal(fitElementsToMargins(t, ['box', 'line'], 'y'), 2);
  assert.deepEqual([t.elements[0].y, t.elements[0].h], [2, 24]);
  assert.deepEqual([t.elements[1].y1, t.elements[1].y2], [2, 26]);
  assert.throws(() => fitElementsToMargins(t, ['box'], 'z'), /fit axis|Einpass-Achse/i);
});

test('fit actions align the visible bounds of rotated boxes to label margins', () => {
  const t = createDefaultTemplate();
  t.elements = [{ id: 'rotated', type: 'rect', x: 10, y: 10, w: 8, h: 4, rotationDeg: 90 }];
  assert.equal(fitElementsToMargins(t, ['rotated'], 'x'), 1);
  assert.deepEqual(getBounds(t.elements[0]), { x: 1, y: 8, w: 48, h: 8 });
  assert.equal(fitElementsToMargins(t, ['rotated'], 'y'), 1);
  assert.deepEqual(getBounds(t.elements[0]), { x: 1, y: 1, w: 48, h: 28 });
});

test('fit actions align the visible rotated endpoints of lines to label margins', () => {
  const t = createDefaultTemplate();
  t.label.widthMm = 50;
  t.label.heightMm = 30;
  t.label.marginsMm = { top: 2, right: 3, bottom: 4, left: 5 };
  t.elements = [{ id: 'rotline', type: 'line', x1: 10, y1: 10, x2: 18, y2: 10, rotationDeg: 90 }];
  assert.equal(fitElementsToMargins(t, ['rotline'], 'y'), 1);
  assert.deepEqual(getBounds(t.elements[0]), { x: 14, y: 2, w: 0, h: 24 });
  assert.equal(fitElementsToMargins(t, ['rotline'], 'x'), 1);
  assert.deepEqual(getBounds(t.elements[0]), { x: 5, y: 2, w: 42, h: 24 });
});

test('making a QR square preserves its center and does not change locked QR codes', () => {
  const t = createDefaultTemplate();
  t.label.marginsMm = { top: 2, right: 3, bottom: 4, left: 5 };
  t.elements = [
    { id: 'qr', type: 'qr', x: 10, y: 8, w: 8, h: 4 },
    { id: 'locked', type: 'qr', x: 20, y: 12, w: 6, h: 4, locked: true },
  ];
  assert.equal(makeQrSquare(t, ['qr', 'locked']), 1);
  assert.deepEqual([t.elements[0].x, t.elements[0].y, t.elements[0].w, t.elements[0].h], [10, 6, 8, 8]);
  assert.deepEqual([t.elements[1].x, t.elements[1].y, t.elements[1].w, t.elements[1].h], [20, 12, 6, 4]);
});

test('ellipses use box bounds for selection, grouping and lock protection', () => {
  const t = createDefaultTemplate();
  t.elements = [
    { id: 'oval', type: 'ellipse', x: 2, y: 3, w: 10, h: 4, locked: false },
    { id: 'box', type: 'rect', x: 20, y: 3, w: 4, h: 4, locked: false },
  ];
  assert.deepEqual(getBounds({ ...t.elements[0], rotationDeg: 90 }), { x: 5, y: 0, w: 4, h: 10 });
  assert.deepEqual(elementsIntersectingBounds(t, { x: 2, y: 3, w: 10, h: 4 }), ['oval']);
  const groupId = groupElements(t, ['oval', 'box']);
  assert.equal(t.elements[0].groupId, groupId);
  assert.equal(t.elements[1].groupId, groupId);
  t.elements[0].locked = true;
  assert.deepEqual(movableIds(t, ['oval', 'box']), []);
  assert.equal(nudge(t, ['oval', 'box'], 1, 0), 0);
  assert.equal(t.elements[1].x, 20);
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
  assert.deepEqual(normalizeSettings({ tooltipDelayMs: -1, tooltipsEnabled: 'yes', showRulers: 'no' }), {
    gridMm: 0.5,
    smartGuides: true,
    showRulers: true,
    preset: '50x30',
    btAutoConnect: false,
    tooltipsEnabled: true,
    tooltipDelayMs: 500,
    language: null,
  });
  assert.equal(normalizeSettings({ showRulers: false }).showRulers, false);
  assert.equal(normalizeSettings({ tooltipDelayMs: 2000 }).tooltipDelayMs, 2000);
  assert.equal(normalizeSettings({ tooltipDelayMs: 2001 }).tooltipDelayMs, 500);

  const storage = memoryStorage();
  const store = createStore({ storage });
  store.setSettings({ tooltipsEnabled: false, tooltipDelayMs: 0, showRulers: false });
  assert.deepEqual(createStore({ storage }).state.settings, {
    gridMm: 0.5,
    smartGuides: true,
    showRulers: false,
    preset: '50x30',
    btAutoConnect: false,
    tooltipsEnabled: false,
    tooltipDelayMs: 0,
    language: null,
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

test('QR corner resizing preserves the original aspect ratio when Shift is held', () => {
  const same = (v) => v;
  assert.deepEqual(
    resizeBox({ x: 10, y: 10, w: 8, h: 4 }, 'se', 4, 8, same, same, 2),
    { x: 10, y: 10, w: 24, h: 12 },
  );
});

test('user templates save, overwrite, delete and skip invalid entries without leaking extra data', () => {
  const storage = memoryStorage();
  const tpl = createDefaultTemplate('50x30');
  const first = upsertUserTemplate([], '  Werkstatt  ', tpl);
  assert.equal(first.replaced, false);
  assert.equal(first.entry.name, 'Werkstatt');
  assert.equal(saveUserTemplates(storage, first.items), true);

  // Overwrite case-insensitively with modified template.
  const modified = createDefaultTemplate('30x20');
  const overwritten = upsertUserTemplate(first.items, 'werkstatt', modified);
  assert.equal(overwritten.replaced, true);
  assert.equal(overwritten.items.length, 1);
  assert.equal(overwritten.items[0].template.label.widthMm, 30);

  // Inject one invalid entry and verify it is skipped and counted.
  const raw = [
    ...overwritten.items,
    { id: 'bad', name: 'Kaputt', template: { version: 1 } },
  ];
  storage.setItem(USER_TEMPLATES_KEY, JSON.stringify(raw));
  const loaded = loadUserTemplates(storage);
  assert.equal(loaded.items.length, 1);
  assert.equal(loaded.invalidCount, 1);
  assert.deepEqual(Object.keys(loaded.items[0]).sort(), ['id', 'name', 'savedAt', 'template']);

  const afterDelete = deleteUserTemplate(loaded.items, loaded.items[0].id);
  assert.equal(afterDelete.length, 0);
});

test('svg element edits are undoable and locked svg elements cannot be moved', () => {
  const store = createStore({ storage: memoryStorage() });
  const svgEl = createElement('svg', store.state.template.label, new Set(store.state.template.elements.map((e) => e.id)));
  store.update((t) => { t.elements.push(svgEl); });
  assert.ok(store.state.template.elements.some((e) => e.id === svgEl.id));

  store.update((t) => {
    const el = t.elements.find((e) => e.id === svgEl.id);
    el.threshold = 180;
    el.invert = true;
    el.locked = true;
  });
  assert.equal(nudge(store.state.template, [svgEl.id], 2, 0), 0);

  store.undo();
  assert.equal(store.state.template.elements.find((e) => e.id === svgEl.id).threshold, 128);
  store.undo();
  assert.equal(store.state.template.elements.some((e) => e.id === svgEl.id), false);
});

test('makeUniqueTemplateName and renameUserTemplate enforce unique non-empty names', () => {
  const tpl = createDefaultTemplate('50x30');
  const first = upsertUserTemplate([], 'Etikett', tpl);
  const second = upsertUserTemplate(first.items, 'Lager', tpl);
  assert.equal(makeUniqueTemplateName(second.items, 'Etikett'), 'Etikett (2)');
  const third = upsertUserTemplate(second.items, 'Etikett (2)', tpl);
  assert.equal(makeUniqueTemplateName(third.items, 'etikett'), 'etikett (3)');

  assert.throws(() => renameUserTemplate(third.items, first.entry.id, '   '), /enter a template name|Vorlagennamen/i);
  assert.throws(() => renameUserTemplate(third.items, first.entry.id, 'lager'), /already exists|bereits/i);
  assert.throws(() => renameUserTemplate(third.items, 'missing', 'Neu'), /not found|nicht gefunden/i);

  const renamed = renameUserTemplate(third.items, first.entry.id, 'Werkstatt');
  assert.equal(renamed.entry.name, 'Werkstatt');
  assert.equal(renamed.items.find((e) => e.id === first.entry.id).name, 'Werkstatt');
});

test('recent drafts store refs for unmodified templates, snapshots for modified/free, and handle delete/eviction', () => {
  const storage = memoryStorage();
  const tpl = createDefaultTemplate('50x30');
  const user = upsertUserTemplate([], 'Mein Layout', tpl).items[0];
  const systemEntry = { id: 'sys-1', name: 'System A' };

  // Unmodified user template stores reference only (no template snapshot).
  let res = upsertRecentDraft([], { name: 'Mein Layout', source: { kind: 'user', templateId: user.id }, isModified: false });
  assert.equal(res.entry.template, undefined);
  assert.equal(res.evicted.length, 0);

  // Modified draft of same user template stores full validated snapshot.
  const modifiedTpl = structuredClone(tpl);
  modifiedTpl.label.widthMm = 42;
  res = upsertRecentDraft(res.items, {
    name: 'Mein Layout', source: { kind: 'user', templateId: user.id }, isModified: true, template: modifiedTpl,
  });
  assert.equal(res.items.length, 2);
  assert.equal(res.entry.template.label.widthMm, 42);

  // Unmodified system template stores reference only.
  res = upsertRecentDraft(res.items, { name: 'System A', source: { kind: 'system', templateId: 'sys-1' }, isModified: false });
  assert.equal(res.entry.template, undefined);

  assert.equal(saveRecentDrafts(storage, res.items), true);
  const loaded = loadRecentDrafts(storage);
  assert.equal(loaded.invalidCount, 0);
  assert.equal(loaded.items.length, 3);

  const resolvedSys = resolveRecentDraft(loaded.items[0], [user], [systemEntry], () => tpl);
  assert.equal(resolvedSys.mode, 'copy');
  assert.equal(resolvedSys.isModified, false);

  const resolvedMod = resolveRecentDraft(loaded.items[1], [user], [systemEntry], () => tpl);
  assert.equal(resolvedMod.mode, 'resume');
  assert.equal(resolvedMod.template.label.widthMm, 42);

  const resolvedRef = resolveRecentDraft(loaded.items[2], [user], [systemEntry], () => tpl);
  assert.equal(resolvedRef.mode, 'copy');
  assert.equal(resolvedRef.name, 'Mein Layout');

  // Renaming template updates unmodified ref draft names only.
  const renamedDrafts = renameDraftsForTemplate(loaded.items, user.id, 'Umbenannt');
  assert.equal(renamedDrafts[2].name, 'Umbenannt');
  assert.equal(renamedDrafts[1].name, 'Mein Layout');

  // Deleting user template warns on modified drafts and removes associated drafts.
  assert.equal(countModifiedDraftsForTemplate(renamedDrafts, user.id), 1);
  const afterDelete = removeDraftsForTemplate(renamedDrafts, user.id);
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].source.kind, 'system');

  // Evicts oldest drafts beyond RECENT_DRAFTS_LIMIT.
  let list = [];
  let evictedTotal = 0;
  for (let i = 0; i < RECENT_DRAFTS_LIMIT + 3; i += 1) {
    const out = upsertRecentDraft(list, {
      name: `Draft ${i}`, source: { kind: 'free' }, isModified: true, template: tpl,
    });
    list = out.items;
    evictedTotal += out.evicted.length;
  }
  assert.equal(list.length, RECENT_DRAFTS_LIMIT);
  assert.equal(evictedTotal, 3);
  assert.equal(list[0].name, `Draft ${RECENT_DRAFTS_LIMIT + 2}`);

  // Invalid draft entry is skipped and counted.
  storage.setItem(RECENT_DRAFTS_KEY, JSON.stringify([{ id: 'bad', source: { kind: 'free' }, isModified: true, template: { version: 1 } }]));
  assert.equal(loadRecentDrafts(storage).invalidCount, 1);
});

test('store tracks autosave status and explicit save dirty state', () => {
  const storage = memoryStorage();
  const store = createStore({ storage });
  assert.equal(store.isDirtySinceExplicitSave, false);

  store.update((t) => { t.elements[0].value = 'Edited'; });
  assert.equal(store.draftSaveStatus, 'saved');
  assert.ok(store.draftSavedAt);
  // Autosave does NOT clear dirty state.
  assert.equal(store.isDirtySinceExplicitSave, true);

  store.markExplicitlySaved({ source: { kind: 'user', templateId: 'tpl-1' }, name: 'Saved' });
  assert.equal(store.isDirtySinceExplicitSave, false);
  assert.equal(store.activeDraftMeta.name, 'Saved');

  // Reloading preserves active draft metadata and dirty state.
  store.update((t) => { t.elements[0].value = 'Edited again'; });
  assert.equal(store.isDirtySinceExplicitSave, true);
  const reloaded = createStore({ storage });
  assert.equal(reloaded.isDirtySinceExplicitSave, true);
  assert.equal(reloaded.activeDraftMeta.source.templateId, 'tpl-1');

  // Failing storage reports error status.
  const failingStorage = {
    getItem: () => null,
    setItem: () => { throw new Error('quota'); },
  };
  const errStore = createStore({ storage: failingStorage });
  errStore.update((t) => { t.elements[0].value = 'Fail'; });
  assert.equal(errStore.draftSaveStatus, 'error');
});

test('exportLocalStorage returns raw 1:1 entries and clearLocalStorage removes all entries', () => {
  const data = new Map([
    ['bnb.settings', '{"language":"de"}'],
    ['bnb.theme', 'dark'],
    ['custom.raw', 'not-json-{abc'],
  ]);
  let cleared = false;
  const storageWithClear = {
    get length() { return data.size; },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null,
    removeItem: (k) => data.delete(k),
    clear: () => { cleared = true; data.clear(); },
  };
  assert.deepEqual(exportLocalStorage(storageWithClear), {
    'bnb.settings': '{"language":"de"}',
    'bnb.theme': 'dark',
    'custom.raw': 'not-json-{abc',
  });
  assert.deepEqual(Object.keys(exportLocalStorage(storageWithClear)), ['bnb.settings', 'bnb.theme', 'custom.raw']);
  clearLocalStorage(storageWithClear);
  assert.equal(cleared, true);
  assert.equal(data.size, 0);

  // Fallback clearing when .clear() is absent.
  const fallbackMap = new Map([['a', '1'], ['b', '2']]);
  const storageNoClear = {
    get length() { return fallbackMap.size; },
    key: (i) => [...fallbackMap.keys()][i] ?? null,
    getItem: (k) => fallbackMap.get(k) ?? null,
    removeItem: (k) => fallbackMap.delete(k),
  };
  clearLocalStorage(storageNoClear);
  assert.equal(fallbackMap.size, 0);
});
