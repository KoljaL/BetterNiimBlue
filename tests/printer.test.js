/** Runs the job runner against the real vendor library; only the byte transport is simulated. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NiimbotAdapter, createJob, createJobControl, pendingEntries, failedEntries,
} from '../src/printer/niimbotAdapter.js';
import { fitToPrinthead } from '../src/render/printCanvas.js';
import { setLocale } from '../src/i18n/index.js';
import { loadVendor, memoryStorage } from './helpers.js';

loadVendor('niimbluelib.min.js');
const lib = globalThis.niimbluelib;

const MODEL_B1 = 4096;
const MODEL_D110 = 2304;

function fakeCanvas(width, height) {
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  data.set([0, 0, 0], 0);
  return { width, height, getContext: () => ({ getImageData: () => ({ data, width, height }) }) };
}

function fakePrinter(modelId, { failOnPage = 0 } = {}) {
  const log = [];
  let printed = 0;
  let copies = 1;
  let pages = 0;
  class FakeClient extends lib.NiimbotAbstractClient {
    constructor() {
      super();
      this.printerInfo.modelId = modelId;
      this.printerInfo.printheadWidth = modelId === MODEL_B1 ? 384 : 96;
    }

    isConnected() { return true; }

    // No real timer in tests; only record that the adapter pauses and resumes it.
    startHeartbeat() { log.push('startHeartbeat'); }

    stopHeartbeat() { log.push('stopHeartbeat'); }

    async sendPacketWaitResponse(packet) {
      const name = lib.RequestCommandId[packet.command];
      if (name !== 'PrintBitmapRow' && name !== 'PrintBitmapRowIndexed' && name !== 'PrintEmptyRow') log.push(name);
      const data = [...packet.data];
      if (name === 'SetPageSize' && data.length === 6) copies = (data[4] << 8) | data[5];
      if (name === 'PrintQuantity') copies = (data[0] << 8) | data[1];
      if (name === 'PrintStart') printed = 0;
      if (name === 'PageEnd') {
        pages += 1;
        if (pages === failOnPage) throw new Error('Papierstau');
        printed += copies;
      }
      if (name === 'PrintStatus') return new lib.NiimbotPacket(0xb3, [printed >> 8, printed & 0xff, 100, 100]);
      return new lib.NiimbotPacket(0, [1]);
    }
  }
  const adapter = new NiimbotAdapter({ getLib: () => lib });
  adapter.client = new FakeClient();
  return { adapter, log, count: (name) => log.filter((n) => n === name).length };
}

const makeJob = (copies) => createJob(copies.map((c, i) => ({ data: {}, copies: c, label: `#${i + 1}` })));
const render = () => fakeCanvas(384, 16);
const statuses = (job) => job.entries.map((e) => e.status);

for (const [name, modelId, taskType, direction] of [['B1', MODEL_B1, 'B1', 'top'], ['D110', MODEL_D110, 'D110', 'left']]) {
  test(`${name}: detects the task, prints every page and ends the job`, async () => {
    const { adapter, count } = fakePrinter(modelId);
    assert.equal(adapter.getInfo().taskType, taskType);
    assert.equal(adapter.getInfo().printDirection, direction);
    const job = makeJob([2, 1]);
    await adapter.print({ job, density: 3, render });
    assert.equal(job.status, 'done', job.error);
    assert.deepEqual(statuses(job), ['printed', 'printed']);
    assert.deepEqual(job.entries.map((e) => e.sentQuantity), [2, 1]);
    assert.equal(count('PrintStart'), 1);
    assert.equal(count('PageEnd'), 2);
    assert.equal(count('PrintEnd'), 1);
    assert.equal(count('stopHeartbeat'), 1);
    assert.equal(count('startHeartbeat'), 1);
  });
}
test('density is clamped to the model range', async () => {
  const { adapter } = fakePrinter(MODEL_D110);
  let used;
  const original = adapter.client.protocol.newPrintTask.bind(adapter.client.protocol);
  adapter.client.protocol.newPrintTask = (type, options) => {
    used = options;
    return original(type, options);
  };
  await adapter.print({ job: makeJob([1]), density: 5, render });
  assert.equal(used.density, 3);
  assert.equal(used.totalPages, 1);
  assert.equal(used.pageColor, lib.PageColorType.SingleColor);
});

test('a failed page ends the job cleanly; retry and resume finish the rest', async () => {
  const { adapter, count } = fakePrinter(MODEL_B1, { failOnPage: 2 });
  const job = makeJob([1, 1, 1]);
  await adapter.print({ job, density: 3, render });
  assert.equal(job.status, 'error');
  assert.match(job.error, /Papierstau/);
  assert.deepEqual(statuses(job), ['sent', 'failed', 'pending']);
  assert.equal(count('PrintEnd'), 1);
  assert.equal(adapter.printing, false);

  const retry = fakePrinter(MODEL_B1).adapter;
  await retry.print({ job, entries: failedEntries(job), density: 3, render });
  assert.deepEqual(statuses(job), ['sent', 'printed', 'pending']);
  assert.equal(job.status, 'paused');
  await retry.print({ job, entries: pendingEntries(job), density: 3, render });
  assert.equal(job.status, 'done');
  assert.deepEqual(statuses(job), ['sent', 'printed', 'printed']);
});

test('pause finishes the sent pages, abort stops the job', async () => {
  const paused = fakePrinter(MODEL_B1);
  const job = makeJob([1, 1, 1]);
  const control = createJobControl();
  await paused.adapter.print({
    job, density: 3, control, render: () => { control.pause(); return render(); },
  });
  assert.equal(job.status, 'paused');
  assert.deepEqual(statuses(job), ['printed', 'pending', 'pending']);
  assert.equal(paused.count('PrintEnd'), 1);

  const aborted = fakePrinter(MODEL_B1);
  const second = makeJob([1, 1]);
  const stop = createJobControl();
  await aborted.adapter.print({
    job: second, density: 3, control: stop, render: () => { stop.abort(); return render(); },
  });
  assert.equal(second.status, 'aborted');
  // The first page was already on its way; it must not be reported as printed or unsent.
  assert.deepEqual(statuses(second), ['sent', 'aborted']);
  assert.equal(aborted.count('PrintEnd'), 1);
});

test('the image encoder receives the head axis as columns', () => {
  const top = lib.ImageEncoder.encodeCanvas(fakeCanvas(384, 240), lib.PageColorType.SingleColor, 'top');
  assert.deepEqual([top.cols, top.rows], [384, 240]);
  const left = lib.ImageEncoder.encodeCanvas(fakeCanvas(240, 96), lib.PageColorType.SingleColor, 'left');
  assert.deepEqual([left.cols, left.rows], [96, 240]);
});

test('canvases wider than the print head are cropped centrally', () => {
  const calls = [];
  const create = (width, height) => ({ width, height, getContext: () => ({ drawImage: (_, x, y) => calls.push([x, y]) }) });
  const out = fitToPrinthead({ width: 400, height: 240 }, 'top', 384, create);
  assert.deepEqual([out.width, out.height, calls[0]], [384, 240, [-8, 0]]);
  const narrow = { width: 240, height: 160 };
  assert.equal(fitToPrinthead(narrow, 'top', 384, create), narrow);
});

test('connect refuses insecure contexts and unsupported transports', async () => {
  setLocale('en');
  const insecure = new NiimbotAdapter({ getLib: () => lib, env: { isSecureContext: false } });
  await assert.rejects(insecure.connect('bluetooth'), /secure context/i);
  const unsupported = new NiimbotAdapter({ getLib: () => lib, env: { isSecureContext: true } });
  await assert.rejects(unsupported.connect('serial'), /not supported/i);
  setLocale('de');
  try {
    await assert.rejects(unsupported.connect('serial'), /nicht unterstützt/);
  } finally {
    setLocale('en');
  }
});

function createFakeBluetoothRig({ withGetDevices = true } = {}) {
  const listeners = new Map();
  let watching = false;
  let online = true;
  let activeClient = null;
  const connectCalls = [];

  const device = {
    id: 'dev-b1-mac',
    name: 'B1-Lab',
    get watchingAdvertisements() { return watching; },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    emitAd() {
      listeners.get('advertisementreceived')?.forEach((fn) => fn({ device }));
    },
    async watchAdvertisements({ signal } = {}) {
      watching = true;
      signal?.addEventListener('abort', () => { watching = false; }, { once: true });
    },
  };

  class MockBtClient extends lib.NiimbotAbstractClient {
    constructor() {
      super();
      this.connectedState = false;
      this.gattServer = undefined;
    }

    isConnected() { return this.connectedState; }

    async fetchRfidInfo() { return {}; }

    startHeartbeat() {}

    stopHeartbeat() {}

    async connect(opts) {
      connectCalls.push(opts?.authorizedDevice ?? null);
      if (!online) throw new Error('NetworkError: Printer offline');
      const target = opts?.authorizedDevice ?? device;
      this.gattServer = { device: target };
      this.connectedState = true;
      this.printerInfo.modelId = MODEL_B1;
      this.printerInfo.printheadWidth = 384;
      activeClient = this;
      return { deviceName: target.name, result: 90 };
    }

    async disconnect() {
      this.connectedState = false;
      this.gattServer = undefined;
    }

    dropLink() {
      this.connectedState = false;
      this.gattServer = undefined;
      this.emit('disconnect', new lib.DisconnectEvent());
    }
  }

  const fakeBluetooth = {
    requestDevice: async () => device,
    ...(withGetDevices ? { getDevices: async () => [device] } : {}),
  };

  const fakeLib = {
    ...lib,
    NiimbotBluetoothClient: MockBtClient,
  };

  return {
    device,
    fakeLib,
    env: { isSecureContext: true, navigator: { bluetooth: fakeBluetooth } },
    connectCalls,
    setOnline: (v) => { online = v; },
    getActiveClient: () => activeClient,
  };
}

const waitUntil = async (predicate, timeoutMs = 1000) => {
  const start = Date.now();
  while (!predicate()) {
    if (Date.now() - start > timeoutMs) throw new Error('Timed out waiting for condition');
    await new Promise((r) => setTimeout(r, 5));
  }
};

test('pairing persists device id and auto-connects after reload via getDevices and advertisements', async () => {
  const storage = memoryStorage();
  const rig = createFakeBluetoothRig();

  const first = new NiimbotAdapter({
    getLib: () => rig.fakeLib,
    env: rig.env,
    storage,
    reconnectOptions: { baseDelayMs: 20, maxDelayMs: 80, adWaitMs: 60 },
  });
  await first.connect('bluetooth');
  assert.equal(first.connected, true);
  assert.deepEqual(first.getSavedBluetoothDevice(), { id: 'dev-b1-mac', name: 'B1-Lab' });
  await first.disconnect();

  // Simulate page reload with a fresh adapter sharing storage.
  rig.connectCalls.length = 0;
  const reloaded = new NiimbotAdapter({
    getLib: () => rig.fakeLib,
    env: rig.env,
    storage,
    reconnectOptions: { baseDelayMs: 20, maxDelayMs: 80, adWaitMs: 60 },
  });
  reloaded.setAutoConnect(true);
  await waitUntil(() => rig.device.watchingAdvertisements);
  rig.device.emitAd();
  await waitUntil(() => reloaded.connected);

  assert.equal(rig.connectCalls.length, 1);
  assert.equal(rig.connectCalls[0], rig.device);
  assert.equal(reloaded.deviceName, 'B1-Lab');
  assert.equal(rig.device.watchingAdvertisements, false);
  await reloaded.disconnect();
});

test('unexpected disconnect retries with backoff, wakes on advertisement, and manual disconnect pauses', async () => {
  const storage = memoryStorage();
  const rig = createFakeBluetoothRig();
  const adapter = new NiimbotAdapter({
    getLib: () => rig.fakeLib,
    env: rig.env,
    storage,
    reconnectOptions: { baseDelayMs: 500, maxDelayMs: 2000, adWaitMs: 15 },
  });

  await adapter.connect('bluetooth');
  adapter.setAutoConnect(true);

  // Printer powers off and drops BLE link -> enters long backoff wait (500 ms).
  rig.setOnline(false);
  rig.getActiveClient().dropLink();
  await waitUntil(() => adapter.getAutoConnectStatus().state === 'waiting');
  assert.equal(adapter.connected, false);
  assert.equal(adapter.getAutoConnectStatus().attempt, 1);

  // Printer switches back on and sends an advertisement -> wakes immediately without waiting 500 ms.
  rig.setOnline(true);
  const beforeWake = Date.now();
  rig.device.emitAd();
  await waitUntil(() => adapter.connected, 200);
  assert.ok(Date.now() - beforeWake < 200);

  // Manual disconnect pauses auto-reconnect; reconnectNow resumes on demand.
  await adapter.disconnect();
  assert.equal(adapter.connected, false);
  assert.equal(adapter.getAutoConnectStatus().paused, true);
  assert.equal(adapter.getAutoConnectStatus().state, 'idle');

  await adapter.reconnectNow();
  assert.equal(adapter.connected, true);
  assert.equal(adapter.getAutoConnectStatus().paused, false);

  await adapter.disconnect();
});

test('auto-connect reports needs-flag without getDevices and needs-pairing after forgetting device', async () => {
  const storage = memoryStorage();
  const initialRig = createFakeBluetoothRig({ withGetDevices: false });
  const pairSession = new NiimbotAdapter({ getLib: () => initialRig.fakeLib, env: initialRig.env, storage });
  await pairSession.connect('bluetooth');
  await pairSession.disconnect();

  // Reload in browser without experimental getDevices() flag enabled.
  const reloadedNoFlag = new NiimbotAdapter({ getLib: () => initialRig.fakeLib, env: initialRig.env, storage });
  reloadedNoFlag.setAutoConnect(true);
  await waitUntil(() => reloadedNoFlag.getAutoConnectStatus().state === 'needs-flag');
  assert.equal(reloadedNoFlag.canReconnectNow(), false);

  reloadedNoFlag.forgetBluetoothDevice();
  assert.equal(reloadedNoFlag.getSavedBluetoothDevice(), null);
  assert.equal(reloadedNoFlag.getAutoConnectStatus().state, 'needs-pairing');
  reloadedNoFlag.setAutoConnect(false);
});

test('Bluetooth diagnostics compare saved ID with browser grants without connecting', async () => {
  const storage = memoryStorage();
  const rig = createFakeBluetoothRig();
  const adapter = new NiimbotAdapter({ getLib: () => rig.fakeLib, env: rig.env, storage });
  await adapter.connect('bluetooth');
  await adapter.disconnect();
  const reloaded = new NiimbotAdapter({ getLib: () => rig.fakeLib, env: rig.env, storage });
  rig.env.navigator.bluetooth.getAvailability = async () => true;
  rig.env.navigator.bluetooth.getDevices = async () => [
    { id: 'other', name: 'Anderer Drucker' },
    rig.device,
  ];

  const result = await reloaded.getBluetoothDiagnostics();
  assert.deepEqual(result.gespeichertesGeraet, { id: 'dev-b1-mac', name: 'B1-Lab' });
  assert.deepEqual(result.bluetoothVerfuegbar, { status: 'ok', verfuegbar: true });
  assert.equal(result.browserFreigaben.anzahl, 2);
  assert.equal(result.browserFreigaben.gespeicherteIdGefunden, true);
  assert.deepEqual(result.browserFreigaben.geraete.map((d) => d.entsprichtGespeicherterId), [false, true]);
  assert.equal(rig.connectCalls.length, 1);

  rig.env.navigator.bluetooth.getDevices = async () => [];
  const missing = await reloaded.getBluetoothDiagnostics();
  assert.equal(missing.browserFreigaben.gespeicherteIdGefunden, false);
  assert.deepEqual(missing.browserFreigaben.geraete, []);
});

test('Bluetooth diagnostics distinguish unsupported APIs and reported errors', async () => {
  const rig = createFakeBluetoothRig({ withGetDevices: false });
  const adapter = new NiimbotAdapter({ getLib: () => rig.fakeLib, env: rig.env, storage: memoryStorage() });
  setLocale('de');
  try {
    const unsupported = await adapter.getBluetoothDiagnostics();
    assert.equal(unsupported.browserFreigaben.status, 'nicht unterstützt');
    assert.equal(unsupported.bluetoothVerfuegbar.status, 'nicht unterstützt');

    rig.env.navigator.bluetooth.getDevices = async () => { throw new DOMException('Zugriff blockiert', 'SecurityError'); };
    rig.env.navigator.bluetooth.getAvailability = () => { throw new Error('Bluetooth nicht erreichbar'); };
    const failed = await adapter.getBluetoothDiagnostics();
    assert.deepEqual(failed.browserFreigaben, { status: 'fehler', fehler: 'SecurityError: Zugriff blockiert' });
    assert.deepEqual(failed.bluetoothVerfuegbar, { status: 'fehler', fehler: 'Error: Bluetooth nicht erreichbar' });
  } finally {
    setLocale('en');
  }
  const unsupportedEn = await adapter.getBluetoothDiagnostics();
  assert.equal(unsupportedEn.browserFreigaben.status, 'error');
  assert.equal(unsupportedEn.bluetoothVerfuegbar.status, 'error');
});
