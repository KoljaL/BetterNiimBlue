/** Wraps @mmote/niimbluelib (global `niimbluelib`) and runs print jobs. */
import { loadBluetoothDevice, saveBluetoothDevice, clearBluetoothDevice } from '../state.js';

// The model metadata has no print head width; used when the printer does not report one.
export const PRINTHEAD_FALLBACK = { B1: 384, B21: 384, D11: 96, D110: 96 };

export const DEFAULT_RECONNECT_OPTIONS = {
  baseDelayMs: 1000,
  maxDelayMs: 30_000,
  adWaitMs: 1500,
};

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
  constructor({
    getLib = () => globalThis.niimbluelib,
    env = globalThis,
    storage = env?.localStorage,
    reconnectOptions = {},
  } = {}) {
    this.getLib = getLib;
    this.env = env;
    this.storage = storage;
    this.reconnectOptions = { ...DEFAULT_RECONNECT_OPTIONS, ...reconnectOptions };
    this.client = null;
    this.deviceName = '';
    this.transport = null;
    this.heartbeat = null;
    this.progress = null;
    this.listeners = new Set();
    this.printing = false;
    this.connecting = false;

    this.autoConnect = false;
    this.reconnectPaused = false;
    this.bluetoothDevice = null;
    this.reconnectState = 'idle';
    this.reconnectAttempt = 0;
    this.reconnectDelayMs = 0;
    this.lastReconnectError = null;

    this._connectSeq = 0;
    this._reconnectAbort = null;
    this._wakeBackoff = null;
    this._visibilityBound = false;
    this._onVisibilityChange = () => {
      if (this.env?.document?.visibilityState !== 'visible') return;
      if (this.connected && !this.printing) {
        safe(() => this.client?.fetchHeartbeatData?.());
        return;
      }
      if (this.autoConnect && !this.reconnectPaused && !this.connected && !this.connecting) {
        if (this._wakeBackoff) this._wakeBackoff({ resetAttempt: true });
        else this._startReconnectLoop();
      }
    };
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(type) {
    this.listeners.forEach((fn) => fn(type, this));
  }

  _getBluetooth() {
    const nav = this.env?.navigator ?? (this.env === globalThis ? globalThis.navigator : undefined);
    return nav?.bluetooth ?? null;
  }

  _syncVisibilityListener() {
    const doc = this.env?.document;
    if (!doc?.addEventListener) return;
    if (this.autoConnect && !this._visibilityBound) {
      doc.addEventListener('visibilitychange', this._onVisibilityChange);
      this._visibilityBound = true;
    } else if (!this.autoConnect && this._visibilityBound) {
      doc.removeEventListener?.('visibilitychange', this._onVisibilityChange);
      this._visibilityBound = false;
    }
  }

  availability() {
    const lib = this.getLib();
    const bt = this._getBluetooth();
    return {
      library: Boolean(lib),
      secure: this.env.isSecureContext !== false,
      bluetooth: Boolean(bt && typeof bt.requestDevice === 'function')
        || (this.env === globalThis && safe(() => lib.NiimbotBluetoothClient.isAvailable(), false)),
      bluetoothAutoReconnect: Boolean(bt && typeof bt.getDevices === 'function'),
      serial: this.env === globalThis
        ? safe(() => lib.NiimbotSerialClient.isAvailable(), false)
        : Boolean(this.env?.navigator?.serial?.requestPort),
    };
  }

  get connected() {
    return Boolean(this.client && safe(() => this.client.isConnected(), false));
  }

  getSavedBluetoothDevice() {
    return loadBluetoothDevice(this.storage);
  }

  getAutoConnectStatus() {
    return {
      enabled: this.autoConnect,
      paused: this.reconnectPaused,
      connecting: this.connecting,
      state: this.reconnectState,
      attempt: this.reconnectAttempt,
      delayMs: this.reconnectDelayMs,
      lastError: this.lastReconnectError,
      savedDevice: this.getSavedBluetoothDevice(),
    };
  }

  async getBluetoothDiagnostics() {
    const bt = this._getBluetooth();
    const savedDevice = this.getSavedBluetoothDevice();
    const errorText = (error) => `${error?.name || 'Error'}: ${error?.message ?? String(error)}`;
    const diagnostics = {
      zeitpunkt: new Date().toISOString(),
      origin: this.env?.location?.origin ?? null,
      browser: this.env?.navigator?.userAgent ?? null,
      sichererKontext: this.env?.isSecureContext ?? null,
      sichtbarkeit: this.env?.document?.visibilityState ?? null,
      api: this.availability(),
      gespeichertesGeraet: savedDevice,
      sitzungsGeraet: this.bluetoothDevice
        ? { id: this.bluetoothDevice.id, name: this.bluetoothDevice.name ?? null }
        : null,
      verbindung: {
        verbunden: this.connected,
        transport: this.transport,
        automatisch: this.getAutoConnectStatus(),
      },
      bluetoothVerfuegbar: { status: 'nicht unterstützt' },
      browserFreigaben: { status: 'nicht unterstützt' },
    };

    const checks = [];
    if (typeof bt?.getAvailability === 'function') {
      checks.push(Promise.resolve().then(() => bt.getAvailability())
        .then((available) => { diagnostics.bluetoothVerfuegbar = { status: 'ok', verfuegbar: available }; })
        .catch((error) => { diagnostics.bluetoothVerfuegbar = { status: 'fehler', fehler: errorText(error) }; }));
    }
    if (typeof bt?.getDevices === 'function') {
      checks.push(Promise.resolve().then(() => bt.getDevices())
        .then((devices) => {
          diagnostics.browserFreigaben = {
            status: 'ok',
            anzahl: devices.length,
            gespeicherteIdGefunden: savedDevice ? devices.some((device) => device.id === savedDevice.id) : null,
            geraete: devices.map((device) => ({
              id: device.id,
              name: device.name ?? null,
              verbunden: device.gatt?.connected ?? null,
              entsprichtGespeicherterId: savedDevice ? device.id === savedDevice.id : null,
            })),
          };
        })
        .catch((error) => { diagnostics.browserFreigaben = { status: 'fehler', fehler: errorText(error) }; }));
    }
    await Promise.all(checks);
    return diagnostics;
  }

  canReconnectNow() {
    if (this.connected) return true;
    if (!this.autoConnect) return false;
    if (this.reconnectState === 'needs-pairing' || this.reconnectState === 'needs-flag') return false;
    const available = this.availability();
    if (!available.library || !available.secure || !available.bluetooth) return false;
    if (this.bluetoothDevice) return true;
    return Boolean(this.getSavedBluetoothDevice() && available.bluetoothAutoReconnect);
  }

  forgetBluetoothDevice() {
    this._stopReconnectLoop();
    this.bluetoothDevice = null;
    this.reconnectPaused = false;
    this.lastReconnectError = null;
    clearBluetoothDevice(this.storage);
    if (this.autoConnect && !this.connected) {
      this.reconnectState = 'needs-pairing';
    }
    this.emit('connection');
  }

  setAutoConnect(enabled) {
    const next = Boolean(enabled);
    if (this.autoConnect === next) {
      if (next && !this.connected && !this.connecting && !this.reconnectPaused && this.reconnectState === 'idle') {
        this._startReconnectLoop();
      }
      return;
    }
    this.autoConnect = next;
    this._syncVisibilityListener();
    if (!next) {
      this.reconnectPaused = false;
      this._stopReconnectLoop();
      this.emit('connection');
      return;
    }
    this.reconnectPaused = false;
    if (this.connected && this.transport === 'bluetooth') {
      const btDevice = this.bluetoothDevice ?? this.client?.gattServer?.device ?? null;
      if (btDevice?.id) {
        this.bluetoothDevice = btDevice;
        saveBluetoothDevice(this.storage, { id: btDevice.id, name: btDevice.name || this.deviceName });
      }
      this.emit('connection');
      return;
    }
    if (!this.connected && !this.connecting) {
      this._startReconnectLoop();
    } else {
      this.emit('connection');
    }
  }

  _stopReconnectLoop() {
    this._connectSeq += 1;
    if (this._reconnectAbort && !this._reconnectAbort.signal.aborted) {
      this._reconnectAbort.abort();
    }
    this._reconnectAbort = null;
    this._wakeBackoff = null;
    this.connecting = false;
    this.reconnectState = 'idle';
    this.reconnectAttempt = 0;
    this.reconnectDelayMs = 0;
  }

  async _disconnectClient() {
    const { client } = this;
    if (!client) return false;
    this.client = null;
    this.heartbeat = null;
    try {
      await client.disconnect();
    } catch (e) {
      console.warn('Trennen fehlgeschlagen', e);
    }
    return true;
  }

  _bindClientEvents(client, transport) {
    const handleUnexpectedDisconnect = () => {
      if (this.client !== client) return;
      this.client = null;
      this.heartbeat = null;
      this.emit('connection');
      if (transport === 'bluetooth' && this.autoConnect && !this.reconnectPaused) {
        this._startReconnectLoop();
      }
    };
    client.on('disconnect', handleUnexpectedDisconnect);
    client.on('heartbeat', (event) => {
      this.heartbeat = event?.data ?? null;
      this.emit('status');
    });
    client.on('heartbeatfailed', (event) => {
      const maxFails = safe(() => client.getHeartbeatMaxFails(), 5);
      if (maxFails > 0 && event?.failedAttempts >= maxFails) {
        queueMicrotask(() => {
          if (this.client === client && !safe(() => client.isConnected(), false)) {
            handleUnexpectedDisconnect();
          }
        });
      }
    });
    client.on('printprogress', (event) => {
      this.progress = event;
      this.emit('progress');
    });
  }

  async _connectBluetoothDevice(authorizedDevice, seq) {
    const lib = this.getLib();
    const client = new lib.NiimbotBluetoothClient();
    this._bindClientEvents(client, 'bluetooth');
    const info = await client.connect(authorizedDevice ? { authorizedDevice } : undefined);
    if (seq !== this._connectSeq) {
      try {
        await client.disconnect();
      } catch {}
      return null;
    }
    this.client = client;
    this.transport = 'bluetooth';
    this.deviceName = info?.deviceName || authorizedDevice?.name || '';
    const btDevice = authorizedDevice ?? client.gattServer?.device ?? null;
    if (btDevice?.id) {
      this.bluetoothDevice = btDevice;
      saveBluetoothDevice(this.storage, { id: btDevice.id, name: btDevice.name || this.deviceName });
    }
    try {
      await client.fetchRfidInfo();
    } catch (e) {
      console.warn('RFID-Abfrage nicht möglich', e);
    }
    return info;
  }

  async _resolveBluetoothDevice(seq) {
    const saved = this.getSavedBluetoothDevice();
    if (this.bluetoothDevice && (!saved || this.bluetoothDevice.id === saved.id)) {
      return { device: this.bluetoothDevice, reason: null };
    }
    if (!saved) {
      return { device: null, reason: 'needs-pairing' };
    }
    const bt = this._getBluetooth();
    if (!bt || typeof bt.getDevices !== 'function') {
      return { device: null, reason: 'needs-flag' };
    }
    let devices = [];
    try {
      devices = await bt.getDevices();
    } catch (e) {
      if (seq !== this._connectSeq) return { device: null, reason: 'aborted' };
      this.lastReconnectError = e?.message ?? String(e);
      return { device: null, reason: 'needs-flag' };
    }
    if (seq !== this._connectSeq) return { device: null, reason: 'aborted' };
    const match = Array.isArray(devices) ? devices.find((d) => d?.id === saved.id) : null;
    if (!match) {
      return { device: null, reason: 'needs-pairing' };
    }
    this.bluetoothDevice = match;
    if (match.name && match.name !== saved.name) {
      saveBluetoothDevice(this.storage, { id: match.id, name: match.name });
    }
    return { device: match, reason: null };
  }

  async _startReconnectLoop({ initialDelayAttempt = 0 } = {}) {
    const available = this.availability();
    if (!this.autoConnect || this.reconnectPaused || this.connected
      || !available.library || !available.secure || !available.bluetooth) {
      return;
    }
    this._stopReconnectLoop();
    const seq = ++this._connectSeq;
    const abort = new AbortController();
    this._reconnectAbort = abort;

    const { device, reason } = await this._resolveBluetoothDevice(seq);
    if (seq !== this._connectSeq || abort.signal.aborted) return;
    if (!device) {
      this.reconnectState = reason === 'aborted' ? 'idle' : reason;
      this.emit('connection');
      return;
    }

    let sawAdSinceLastTry = false;
    let notifyAd = null;
    const onAd = () => {
      sawAdSinceLastTry = true;
      notifyAd?.();
    };
    const canWatchAds = typeof device.watchAdvertisements === 'function';
    if (canWatchAds) {
      device.addEventListener?.('advertisementreceived', onAd);
      safe(() => { device.watchAdvertisements({ signal: abort.signal })?.catch?.(() => {}); });
    }

    const waitBackoff = (attempt, allowAdWake) => {
      const delay = Math.min(
        this.reconnectOptions.maxDelayMs,
        this.reconnectOptions.baseDelayMs * (2 ** (attempt - 1)),
      );
      this.reconnectState = 'waiting';
      this.reconnectAttempt = attempt;
      this.reconnectDelayMs = delay;
      this.emit('connection');
      return new Promise((resolve) => {
        let settled = false;
        const finish = (why) => {
          if (settled) return;
          settled = true;
          if (notifyAd === onWakeAd) notifyAd = null;
          if (this._wakeBackoff === onManualWake) this._wakeBackoff = null;
          clearTimeout(timer);
          abort.signal.removeEventListener('abort', onAbort);
          resolve(why);
        };
        const onAbort = () => finish('abort');
        const onWakeAd = () => {
          if (allowAdWake) finish('ad');
        };
        const onManualWake = (opts) => finish(opts?.resetAttempt ? 'reset' : 'wake');
        const timer = setTimeout(() => finish('timeout'), delay);
        abort.signal.addEventListener('abort', onAbort, { once: true });
        if (canWatchAds && allowAdWake) {
          if (sawAdSinceLastTry) {
            finish('ad');
            return;
          }
          notifyAd = onWakeAd;
        }
        this._wakeBackoff = onManualWake;
      });
    };

    let attempt = initialDelayAttempt;
    try {
      if (attempt > 0) {
        const wake = await waitBackoff(attempt, true);
        if (wake === 'ad' || wake === 'reset') attempt = 0;
      }

      while (seq === this._connectSeq && !abort.signal.aborted
        && this.autoConnect && !this.reconnectPaused && !this.connected) {
        while (this.printing && seq === this._connectSeq && !abort.signal.aborted) {
          await new Promise((resolve) => {
            const timer = setTimeout(resolve, 50);
            abort.signal.addEventListener('abort', () => { clearTimeout(timer); resolve(); }, { once: true });
          });
        }
        if (seq !== this._connectSeq || abort.signal.aborted) break;

        this.reconnectState = 'connecting';
        this.reconnectAttempt = attempt + 1;
        this.reconnectDelayMs = 0;
        this.connecting = true;
        this.emit('connection');

        if (canWatchAds && attempt === 0 && !sawAdSinceLastTry && this.reconnectOptions.adWaitMs > 0) {
          await new Promise((resolve) => {
            const done = () => {
              if (notifyAd === done) notifyAd = null;
              clearTimeout(timer);
              abort.signal.removeEventListener('abort', done);
              resolve();
            };
            notifyAd = done;
            const timer = setTimeout(done, this.reconnectOptions.adWaitMs);
            abort.signal.addEventListener('abort', done, { once: true });
          });
        }
        if (seq !== this._connectSeq || abort.signal.aborted) break;

        const hadAdForThisAttempt = sawAdSinceLastTry;
        sawAdSinceLastTry = false;

        try {
          await this._connectBluetoothDevice(device, seq);
          if (seq !== this._connectSeq) break;
          this.connecting = false;
          this.reconnectState = 'idle';
          this.reconnectAttempt = 0;
          this.reconnectDelayMs = 0;
          this.lastReconnectError = null;
          this.emit('connection');
          return;
        } catch (e) {
          if (seq !== this._connectSeq || abort.signal.aborted) break;
          this.connecting = false;
          attempt += 1;
          this.lastReconnectError = e?.message ?? String(e);
          const wakeReason = await waitBackoff(attempt, !hadAdForThisAttempt);
          if (wakeReason === 'ad' || wakeReason === 'reset') {
            attempt = 0;
          }
        }
      }
    } finally {
      if (canWatchAds) device.removeEventListener?.('advertisementreceived', onAd);
      if (!abort.signal.aborted) abort.abort();
      if (this._reconnectAbort === abort) this._reconnectAbort = null;
      if (seq === this._connectSeq) {
        this.connecting = false;
      }
    }
  }

  async reconnectNow() {
    const available = this.availability();
    if (!available.library) throw new Error('vendor/niimbluelib.min.js wurde nicht geladen');
    if (!available.secure) throw new Error('Kein Secure Context: App über http://localhost oder https:// öffnen');
    if (!available.bluetooth) throw new Error('Web Bluetooth wird von diesem Browser nicht unterstützt');

    this.reconnectPaused = false;
    this._stopReconnectLoop();
    const seq = ++this._connectSeq;
    const { device, reason } = await this._resolveBluetoothDevice(seq);
    if (seq !== this._connectSeq) return null;
    if (!device) {
      if (this.autoConnect) {
        this.reconnectState = reason === 'aborted' ? 'idle' : reason;
        this.emit('connection');
      }
      throw new Error(
        reason === 'needs-flag'
          ? 'Chrome-Flag #enable-experimental-web-platform-features ist nicht aktiv'
          : 'Kein freigegebener Bluetooth-Drucker gefunden – bitte einmalig über „Bluetooth verbinden“ koppeln',
      );
    }

    await this._disconnectClient();
    this.connecting = true;
    this.reconnectState = 'connecting';
    this.reconnectAttempt = 1;
    this.emit('connection');

    if (typeof device.watchAdvertisements === 'function' && this.reconnectOptions.adWaitMs > 0) {
      const abort = new AbortController();
      this._reconnectAbort = abort;
      await new Promise((resolve) => {
        const done = () => {
          device.removeEventListener?.('advertisementreceived', done);
          clearTimeout(timer);
          abort.signal.removeEventListener('abort', done);
          resolve();
        };
        device.addEventListener?.('advertisementreceived', done);
        safe(() => { device.watchAdvertisements({ signal: abort.signal })?.catch?.(() => {}); });
        const timer = setTimeout(done, this.reconnectOptions.adWaitMs);
        abort.signal.addEventListener('abort', done, { once: true });
      });
      if (!abort.signal.aborted) abort.abort();
      if (this._reconnectAbort === abort) this._reconnectAbort = null;
    }

    if (seq !== this._connectSeq) return null;
    try {
      await this._connectBluetoothDevice(device, seq);
      if (seq !== this._connectSeq) return null;
      this.connecting = false;
      this.reconnectState = 'idle';
      this.reconnectAttempt = 0;
      this.reconnectDelayMs = 0;
      this.lastReconnectError = null;
      this.emit('connection');
      return this.getInfo();
    } catch (e) {
      if (seq === this._connectSeq) {
        this.connecting = false;
        this.lastReconnectError = e?.message ?? String(e);
        if (this.autoConnect && !this.reconnectPaused) {
          this._startReconnectLoop({ initialDelayAttempt: 1 });
        } else {
          this.reconnectState = 'idle';
          this.emit('connection');
        }
      }
      throw e;
    }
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
    this.reconnectPaused = false;
    this._stopReconnectLoop();
    const seq = ++this._connectSeq;
    await this._disconnectClient();
    this.connecting = true;
    this.emit('connection');

    try {
      if (transport === 'bluetooth') {
        await this._connectBluetoothDevice(undefined, seq);
        if (seq !== this._connectSeq) return;
      } else {
        const lib = this.getLib();
        const client = new lib.NiimbotSerialClient();
        this._bindClientEvents(client, 'serial');
        const info = await client.connect();
        if (seq !== this._connectSeq) {
          try {
            await client.disconnect();
          } catch {}
          return;
        }
        this.client = client;
        this.transport = 'serial';
        this.deviceName = info?.deviceName ?? '';
        try {
          await client.fetchRfidInfo();
        } catch (e) {
          console.warn('RFID-Abfrage nicht möglich', e);
        }
      }
      this.reconnectState = 'idle';
      this.reconnectAttempt = 0;
      this.reconnectDelayMs = 0;
      this.lastReconnectError = null;
    } catch (e) {
      if (seq === this._connectSeq && this.autoConnect && !this.connected && !this.reconnectPaused) {
        if (this.getSavedBluetoothDevice()) {
          this._startReconnectLoop({ initialDelayAttempt: 1 });
        } else {
          this.reconnectState = 'needs-pairing';
        }
      }
      throw e;
    } finally {
      if (seq === this._connectSeq) {
        this.connecting = false;
        this.emit('connection');
      }
    }
  }

  async disconnect() {
    const wasReconnecting = this.reconnectState !== 'idle' || this.connecting;
    if (this.autoConnect) this.reconnectPaused = true;
    this._stopReconnectLoop();
    const hadClient = await this._disconnectClient();
    if (hadClient || wasReconnecting || this.autoConnect) {
      this.emit('connection');
    }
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
