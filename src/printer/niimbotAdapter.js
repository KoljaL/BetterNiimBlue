/** Wraps @mmote/niimbluelib (global `niimbluelib`) and runs print jobs. */

// The model metadata has no print head width; used when the printer does not report one.
export const PRINTHEAD_FALLBACK = { B1: 384, B21: 384, D11: 96, D110: 96 };

const DRAIN_TIMEOUT_MS = 60_000;

export function createJob(items, extra = {}) {
  return {
    id: `job-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    status: 'idle',
    error: null,
    entries: items.map((item, i) => ({ pageIndex: i + 1, item, status: 'pending', sentQuantity: 0, error: null })),
    ...extra,
  };
}

export const pendingEntries = (job) => job.entries.filter((e) => e.status === 'pending');
export const failedEntries = (job) => job.entries.filter((e) => e.status === 'failed');

export function createJobControl() {
  let release;
  const control = {
    stopRequested: null,
    aborted: new Promise((resolve) => { release = resolve; }),
    pause() {
      control.stopRequested ??= 'pause';
    },
    abort() {
      control.stopRequested = 'abort';
      release();
    },
  };
  return control;
}

const ABORTED = Symbol('aborted');

/** Status polling in the library never times out on its own, so abort must be able to interrupt it. */
async function waitOrAbort(promise, control) {
  const result = await Promise.race([promise, control.aborted.then(() => ABORTED)]);
  if (result === ABORTED) promise.catch(() => {});
  return result;
}

const withTimeout = (promise, ms) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Zeitüberschreitung beim Warten auf den Drucker')), ms);
  promise.then(resolve, reject).finally(() => clearTimeout(timer));
});

/**
 * Prints `entries` (subset of job.entries) as one printer job.
 * Pause finishes the pages already sent; abort ends the job immediately.
 *
 * @param render (item, printDirection) => canvas
 */
export async function runPrintJob({
  client, lib, job, entries = pendingEntries(job), taskType, printDirection, density,
  render, control = createJobControl(), onUpdate = () => {},
}) {
  if (!entries.length) return job;
  const totalPages = entries.reduce((sum, e) => sum + e.item.copies, 0);
  const printTask = client.protocol.newPrintTask(taskType, {
    totalPages,
    density,
    pageColor: lib.PageColorType.SingleColor,
    statusPollIntervalMs: 100,
    statusTimeoutMs: 8000,
  });

  const sent = [];
  let current = null;
  const confirmSent = () => {
    sent.forEach((e) => { e.status = 'printed'; });
  };
  job.status = 'running';
  job.error = null;
  entries.forEach((e) => Object.assign(e, { status: 'pending', error: null, sentQuantity: 0 }));
  onUpdate(job);

  try {
    await printTask.printInit();

    for (const entry of entries) {
      if (control.stopRequested) break;
      current = entry;
      entry.status = 'printing';
      onUpdate(job);

      const canvas = render(entry.item, printDirection);
      const encoded = lib.ImageEncoder.encodeCanvas(canvas, lib.PageColorType.SingleColor, printDirection);
      await printTask.printPage(encoded, entry.item.copies);
      if ((await waitOrAbort(printTask.waitForPageFinished(), control)) === ABORTED) break;

      entry.status = 'sent';
      entry.sentQuantity = entry.item.copies;
      sent.push(entry);
      current = null;
      onUpdate(job);
    }

    if (!control.stopRequested) {
      if ((await waitOrAbort(printTask.waitForFinished(), control)) !== ABORTED) confirmSent();
    } else if (control.stopRequested === 'pause' && sent.length) {
      // Wait for the buffered pages before printEnd would cut the job short.
      printTask.setPrintOptions({ totalPages: sent.reduce((sum, e) => sum + e.sentQuantity, 0) });
      if ((await waitOrAbort(withTimeout(printTask.waitForFinished(), DRAIN_TIMEOUT_MS), control)) !== ABORTED) confirmSent();
    }

    if (control.stopRequested === 'abort') {
      job.status = 'aborted';
      if (current) current.status = 'aborted';
      entries.filter((e) => e.status === 'pending').forEach((e) => { e.status = 'aborted'; });
    } else {
      job.status = pendingEntries(job).length ? 'paused' : 'done';
    }
  } catch (e) {
    const message = e?.message ?? String(e);
    job.status = 'error';
    job.error = message;
    const failed = current ?? sent.at(-1) ?? entries[0];
    failed.status = 'failed';
    failed.error = message;
  } finally {
    try {
      await printTask.printEnd();
    } catch (e) {
      job.error ??= `printEnd fehlgeschlagen: ${e?.message ?? e}`;
    }
    onUpdate(job);
  }
  return job;
}

const safe = (fn, fallback) => {
  try {
    return fn() ?? fallback;
  } catch {
    return fallback;
  }
};

export class NiimbotAdapter {
  constructor({ getLib = () => globalThis.niimbluelib, env = globalThis } = {}) {
    this.getLib = getLib;
    this.env = env;
    this.client = null;
    this.deviceName = '';
    this.transport = null;
    this.heartbeat = null;
    this.progress = null;
    this.listeners = new Set();
    this.printing = false;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(type) {
    this.listeners.forEach((fn) => fn(type, this));
  }

  availability() {
    const lib = this.getLib();
    return {
      library: Boolean(lib),
      secure: this.env.isSecureContext !== false,
      bluetooth: safe(() => lib.NiimbotBluetoothClient.isAvailable(), false),
      serial: safe(() => lib.NiimbotSerialClient.isAvailable(), false),
    };
  }

  get connected() {
    return Boolean(this.client && safe(() => this.client.isConnected(), false));
  }

  async connect(transport = 'bluetooth') {
    const available = this.availability();
    if (!available.library) throw new Error('vendor/niimbluelib.min.js wurde nicht geladen');
    if (!available.secure) {
      throw new Error('Kein Secure Context: App über http://localhost oder https:// öffnen');
    }
    if (!available[transport]) {
      throw new Error(`Web ${transport === 'serial' ? 'Serial' : 'Bluetooth'} wird von diesem Browser nicht unterstützt`);
    }
    await this.disconnect();

    const lib = this.getLib();
    const client = transport === 'serial' ? new lib.NiimbotSerialClient() : new lib.NiimbotBluetoothClient();
    client.on('disconnect', () => {
      if (this.client !== client) return;
      this.client = null;
      this.heartbeat = null;
      this.emit('connection');
    });
    client.on('heartbeat', (event) => {
      this.heartbeat = event?.data ?? null;
      this.emit('status');
    });
    client.on('printprogress', (event) => {
      this.progress = event;
      this.emit('progress');
    });

    const info = await client.connect();
    this.client = client;
    this.transport = transport;
    this.deviceName = info?.deviceName ?? '';

    // Status queries are optional: third party rolls have no RFID tag.
    try {
      await client.fetchRfidInfo();
    } catch (e) {
      console.warn('RFID-Abfrage nicht möglich', e);
    }
    this.emit('connection');
  }

  async disconnect() {
    const { client } = this;
    if (!client) return;
    this.client = null;
    this.heartbeat = null;
    try {
      await client.disconnect();
    } catch (e) {
      console.warn('Trennen fehlgeschlagen', e);
    }
    this.emit('connection');
  }

  getInfo() {
    if (!this.client) return null;
    const c = this.client;
    const meta = safe(() => c.getModelMetadata(), undefined);
    const printer = safe(() => c.getPrinterInfo(), {});
    return {
      deviceName: this.deviceName,
      transport: this.transport,
      model: meta?.model ?? (printer.modelId !== undefined ? `ID ${printer.modelId}` : 'unbekannt'),
      knownModel: meta?.model ?? null,
      dpi: meta?.dpi ?? null,
      printDirection: meta?.printDirection ?? null,
      printheadPx: meta?.printheadPixels ?? printer.printheadWidth ?? PRINTHEAD_FALLBACK[meta?.model] ?? null,
      densityMin: meta?.densityMin ?? 1,
      densityMax: meta?.densityMax ?? 5,
      taskType: safe(() => c.getPrintTaskType(), null),
      battery: this.heartbeat?.batteryPercents ?? printer.batteryPercents ?? null,
      lidClosed: this.heartbeat?.lidClosed ?? null,
      rfid: safe(() => c.getRfidInfo().labelRfidInfo, null),
    };
  }

  /** Runs a job on the connected printer; the heartbeat is paused to keep the link quiet. */
  async print({ job, entries, taskType, printDirection, density, render, control, onUpdate }) {
    if (!this.client) throw new Error('Kein Drucker verbunden');
    if (this.printing) throw new Error('Es läuft bereits ein Druckauftrag');
    const { client } = this;
    const info = this.getInfo();
    this.printing = true;
    try {
      safe(() => client.stopHeartbeat());
      return await runPrintJob({
        client,
        lib: this.getLib(),
        job,
        entries,
        control,
        onUpdate,
        render,
        taskType: taskType || info.taskType || 'B1',
        printDirection: printDirection || info.printDirection || 'top',
        density: Math.min(info.densityMax, Math.max(info.densityMin, density)),
      });
    } finally {
      this.printing = false;
      if (this.client === client) safe(() => client.startHeartbeat());
      this.emit('status');
    }
  }
}
