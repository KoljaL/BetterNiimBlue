/** Runs the job runner against the real vendor library; only the byte transport is simulated. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NiimbotAdapter, createJob, createJobControl, pendingEntries, failedEntries,
} from '../src/printer/niimbotAdapter.js';
import { fitToPrinthead } from '../src/render/printCanvas.js';
import { loadVendor } from './helpers.js';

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
  const insecure = new NiimbotAdapter({ getLib: () => lib, env: { isSecureContext: false } });
  await assert.rejects(insecure.connect('bluetooth'), /Secure Context/);
  const unsupported = new NiimbotAdapter({ getLib: () => lib, env: { isSecureContext: true } });
  await assert.rejects(unsupported.connect('serial'), /nicht unterstützt/);
});
