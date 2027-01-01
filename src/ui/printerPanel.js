/** Printer connection, print actions, print tuning, calibration and job protocol. */
import { createJob, createJobControl, pendingEntries, failedEntries } from '../printer/niimbotAdapter.js';
import { renderPrintCanvas, renderCalibrationCanvas, fitToPrinthead, DEFAULT_CALIBRATION } from '../render/printCanvas.js';
import { renderCarrierCanvas } from '../render/printCanvas.js';
import { ensureTemplateSvgRasters } from '../render/svgRaster.js';
import { calculateLayout, packSeries, planCarrierLayouts, scaleTemplate } from '../model/layout.js';
import { createSeriesItems, hasSystemPlaceholders } from '../data/merge.js';
import { loadCalibration, saveCalibration } from '../state.js';
import { h, select, toast } from './dom.js';

const STATUS_LABELS = {
  pending: '⏳ wartet',
  printing: '◌ druckt …',
  sent: '• gesendet (unbestätigt)',
  printed: '✓ gedruckt',
  failed: '✕ fehlgeschlagen',
  aborted: '⊘ abgebrochen',
};
const JOB_LABELS = {
  idle: 'bereit', running: 'läuft', paused: 'pausiert', aborted: 'abgebrochen', error: 'Fehler', done: 'fertig',
};
const CALIBRATION_FIELDS = [
  ['offsetXMm', 'Versatz X (mm)', 0.1], ['offsetYMm', 'Versatz Y (mm)', 0.1], ['rotationDeg', 'Drehung (°)', 0.1],
  ['scaleX', 'Skalierung X', 0.001], ['scaleY', 'Skalierung Y', 0.001],
];

export function createPrinterPanel({
  host,
  layoutMount,
  overridesMount,
  diagnosticsMount,
  store,
  adapter,
  getBatchItems,
  onProfileChange,
  onStatusChange,
  storage = globalThis.localStorage,
}) {
  let job = null;
  let control = null;
  let statusSignature = null;

  const settings = () => store.state.settings;
  const label = () => store.state.template.label;
  const calibrationLabel = () => store.state.template.layout?.mode === 'multiple'
    ? {
        widthMm: store.state.template.layout.carrierWidthMm,
        heightMm: store.state.template.layout.carrierHeightMm,
        dpi: store.state.template.label.dpi,
      }
    : store.state.template.label;

  /** Effective hardware parameters: manual override, then connected printer, then defaults. */
  function getPrintProfile() {
    const info = adapter.getInfo();
    const model = info?.knownModel ?? null;
    return {
      model,
      printDirection: settings().printDirection || info?.printDirection || 'top',
      printheadPx: settings().printheadPx || info?.printheadPx || null,
      taskType: settings().taskType || info?.taskType || null,
      calibration: loadCalibration(storage, model, calibrationLabel()),
    };
  }

  const renderForPrint = (template) => (item, direction) => {
    const profile = getPrintProfile();
    if (template.layout?.mode === 'multiple' && item.page) {
      const canvas = renderCarrierCanvas(template, item.page, loadCalibration(storage, profile.model, {
        widthMm: template.layout.carrierWidthMm,
        heightMm: template.layout.carrierHeightMm,
        dpi: template.label.dpi,
      }), direction);
      return fitToPrinthead(canvas, direction, profile.printheadPx);
    }
    const canvas = renderPrintCanvas(template, item.data, loadCalibration(storage, profile.model, template.label), direction, {
      context: item.context,
    });
    return fitToPrinthead(canvas, direction, profile.printheadPx);
  };

  // ---- connection ------------------------------------------------------------

  const statusHost = h('div', { class: 'printer-status' });
  const connectButtons = h('div', { class: 'buttons' });
  const autoConnectInput = h('input', {
    type: 'checkbox',
    name: 'btAutoConnect',
    checked: Boolean(settings().btAutoConnect),
    onchange: (e) => {
      const enabled = e.target.checked;
      store.setSettings({ btAutoConnect: enabled });
      adapter.setAutoConnect(enabled);
      statusSignature = null;
      renderStatus();
    },
  });
  const autoConnectToggle = h('div', { class: 'buttons' },
    h('label', { class: 'check' }, autoConnectInput, 'Bluetooth automatisch verbinden & halten'),
  );
  const diagnosticsOutput = h('textarea', {
    readOnly: true, rows: 10, name: 'btDiagnostics', 'aria-label': 'Bluetooth-Diagnoseausgabe',
    value: 'Noch keine Diagnose erstellt.',
  });
  const diagnosticsButton = h('button', {
    type: 'button',
    onclick: async () => {
      diagnosticsButton.disabled = true;
      diagnosticsOutput.value = 'Diagnose wird erstellt …';
      try {
        diagnosticsOutput.value = JSON.stringify(await adapter.getBluetoothDiagnostics(), null, 2);
      } catch (e) {
        diagnosticsOutput.value = `Diagnose fehlgeschlagen: ${e?.name || 'Error'}: ${e?.message ?? e}`;
      } finally {
        diagnosticsButton.disabled = false;
      }
    },
  }, 'Diagnose aktualisieren');
  const diagnostics = h('details', { class: 'bluetooth-diagnostics panel-section' },
    h('summary', {}, 'Bluetooth-Diagnose'),
    h('p', { class: 'help' }, 'Nach dem Neuladen aktualisieren. Die Ausgabe enthält Geräte-IDs, Gerätenamen und Browserdaten; vor dem Weitergeben prüfen.'),
    diagnosticsButton,
    diagnosticsOutput,
  );

  async function connect(transport) {
    try {
      connectButtons.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      statusHost.replaceChildren(h('p', {}, 'Verbinde …'));
      await adapter.connect(transport);
      toast('Drucker verbunden');
    } catch (e) {
      toast(e?.name === 'NotFoundError' ? 'Keine Geräteauswahl getroffen' : `Verbindung fehlgeschlagen: ${e?.message ?? e}`, 'error');
    } finally {
      statusSignature = null;
      renderStatus();
    }
  }

  async function reconnectSaved() {
    try {
      connectButtons.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      statusHost.replaceChildren(h('p', {}, 'Verbinde automatisch …'));
      await adapter.reconnectNow();
      toast('Drucker verbunden');
    } catch (e) {
      toast(`Wiederverbindung fehlgeschlagen: ${e?.message ?? e}`, 'error');
    } finally {
      statusSignature = null;
      renderStatus();
    }
  }

  function renderStatus() {
    autoConnectInput.checked = Boolean(settings().btAutoConnect);
    renderActions();
    const available = adapter.availability();
    const info = adapter.getInfo();
    const auto = adapter.getAutoConnectStatus();
    const signature = JSON.stringify([available, info, auto, adapter.printing, label().dpi]);
    if (signature === statusSignature) return;
    statusSignature = signature;
    const notes = [];
    if (!available.secure) notes.push('Kein Secure Context: Bitte über http://localhost:3000 oder https öffnen.');
    if (available.secure && !available.bluetooth && !available.serial) {
      notes.push('Dieser Browser unterstützt weder Web Bluetooth noch Web Serial (Chrome oder Edge verwenden).');
    }
    if (auto.enabled && !info) {
      if (auto.state === 'needs-flag') {
        notes.push('Für Auto-Verbindung nach Neuladen der Seite muss in Chrome chrome://flags/#enable-experimental-web-platform-features aktiviert sein.');
      } else if (auto.state === 'needs-pairing' && auto.savedDevice) {
        notes.push(`Keine aktive Browser-Freigabe für „${auto.savedDevice.name || auto.savedDevice.id}“. Bitte einmalig erneut über „Bluetooth verbinden“ koppeln.`);
      }
    }

    const canManualReconnect = !info && Boolean(auto.savedDevice) && !auto.connecting
      && available.bluetooth && auto.state !== 'needs-flag' && auto.state !== 'needs-pairing'
      && (available.bluetoothAutoReconnect || Boolean(adapter.bluetoothDevice));
    connectButtons.replaceChildren(...(info
      ? [h('button', { type: 'button', onclick: () => adapter.disconnect(), disabled: adapter.printing }, 'Trennen')]
      : [
        h('button', { type: 'button', class: 'primary', disabled: !available.bluetooth || auto.connecting, onclick: () => connect('bluetooth') }, 'Bluetooth verbinden'),
        h('button', { type: 'button', disabled: !available.serial || auto.connecting, onclick: () => connect('serial') }, 'USB (Seriell) verbinden'),
        canManualReconnect && h('button', { type: 'button', onclick: reconnectSaved }, 'Jetzt wiederverbinden'),
      ].filter(Boolean)));

    const rows = info ? [
      ['Gerät', info.deviceName || '–'],
      ['Modell', info.model],
      ['Auflösung', info.dpi ? `${info.dpi} dpi` : '–'],
      ['Druckrichtung', info.printDirection ?? '–'],
      ['Druckkopf', info.printheadPx ? `${info.printheadPx} px` : '–'],
      ['Druckaufgabe', info.taskType ?? 'unbekannt (B1)'],
      info.battery !== null && ['Akku', `${info.battery} %`],
      info.lidClosed !== null && ['Deckel', info.lidClosed ? 'geschlossen' : 'offen'],
      info.rfid?.tagPresent && ['Rolle (RFID)', info.rfid.barCode || info.rfid.serialNumber || 'erkannt'],
    ].filter(Boolean) : [];

    let stateText = '○ Nicht verbunden';
    let pillState = 'off';
    let pillText = 'Nicht verbunden';
    if (info) {
      stateText = '● Verbunden';
      pillState = 'connected';
      pillText = info.deviceName || info.model || 'Verbunden';
    } else if (auto.enabled && auto.connecting) {
      stateText = `◌ Verbinde automatisch${auto.savedDevice?.name ? ` mit ${auto.savedDevice.name}` : ''} …`;
      pillState = 'connecting';
      pillText = 'Verbinde …';
    } else if (auto.state === 'waiting') {
      const secs = Math.max(1, Math.round(auto.delayMs / 1000));
      stateText = `◌ Warte auf ${auto.savedDevice?.name || 'Bluetooth-Drucker'} (Versuch ${auto.attempt}, erneut in ${secs} s) …`;
      pillState = 'connecting';
      pillText = 'Wartet …';
    } else if (auto.enabled && auto.paused) {
      stateText = '○ Nicht verbunden (Auto-Verbindung pausiert)';
    }

    const savedRow = !info && auto.savedDevice && h('div', { class: 'buttons help' },
      h('span', {}, `Gespeichertes Gerät: ${auto.savedDevice.name || auto.savedDevice.id}`),
      h('button', { type: 'button', disabled: auto.connecting, onclick: () => adapter.forgetBluetoothDevice() }, 'Vergessen'),
    );
    const setupHelp = !info && auto.enabled && !auto.savedDevice
      && h('p', { class: 'help' }, 'Einmalig über „Bluetooth verbinden“ koppeln, damit der Drucker für künftige Sitzungen gespeichert wird.');

    const dpiMismatch = info?.dpi && info.dpi !== label().dpi;
    statusHost.replaceChildren(...[
      h('p', { class: `state ${info ? 'on' : 'off'}` }, stateText),
      savedRow,
      setupHelp,
      rows.length && h('dl', {}, rows.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
      dpiMismatch && h('div', { class: 'warning' },
        `Vorlage nutzt ${label().dpi} dpi, der Drucker ${info.dpi} dpi. `,
        h('button', { type: 'button', onclick: () => store.update((t) => { t.label.dpi = info.dpi; }) }, `Auf ${info.dpi} dpi umstellen`)),
      ...notes.map((n) => h('div', { class: 'warning' }, n)),
    ].filter(Boolean));

    onStatusChange?.({
      state: pillState,
      text: pillText,
      canPrint: adapter.connected || adapter.canReconnectNow(),
      printing: adapter.printing,
    });
  }

  // ---- print tuning (Dichte & Schwelle sliders) ------------------------------

  const densityRange = h('input', {
    type: 'range', min: 1, max: 5, step: 1, name: 'density-range', 'aria-label': 'Druckdichte Regler',
    oninput: (e) => {
      const value = Number(e.target.value);
      densityInput.value = String(value);
      store.update((t) => { t.print.density = value; }, { coalesce: 'density' });
    },
  });
  const densityInput = h('input', {
    type: 'number', min: 1, max: 5, step: 1, name: 'density',
    oninput: (e) => {
      const v = e.target.valueAsNumber;
      const ok = Number.isInteger(v) && v >= 1 && v <= 5;
      densityInput.classList.toggle('invalid', !ok);
      if (!ok) return;
      densityRange.value = String(v);
      store.update((t) => { t.print.density = v; }, { coalesce: 'density' });
    },
    onblur: () => { densityInput.classList.remove('invalid'); renderPrintTuning(); },
  });

  const thresholdRange = h('input', {
    type: 'range', min: 1, max: 254, step: 1, name: 'threshold-range', 'aria-label': 'Schwellwert Regler',
    oninput: (e) => {
      const value = Number(e.target.value);
      thresholdInput.value = String(value);
      store.update((t) => { t.print.threshold = value; }, { coalesce: 'threshold' });
    },
  });
  const thresholdInput = h('input', {
    type: 'number', min: 1, max: 254, step: 1, name: 'threshold',
    oninput: (e) => {
      const v = e.target.valueAsNumber;
      const ok = Number.isInteger(v) && v >= 1 && v <= 254;
      thresholdInput.classList.toggle('invalid', !ok);
      if (!ok) return;
      thresholdRange.value = String(v);
      store.update((t) => { t.print.threshold = v; }, { coalesce: 'threshold' });
    },
    onblur: () => { thresholdInput.classList.remove('invalid'); renderPrintTuning(); },
  });

  const printTuning = h('div', { class: 'panel-section-plain' },
    h('h3', {}, 'Druckbild'),
    h('div', { class: 'setting' },
      h('label', { for: 'density-input' }, 'Dichte (1–5)'),
      h('div', { class: 'slider-row' }, densityRange, densityInput),
    ),
    h('div', { class: 'setting' },
      h('label', { for: 'threshold-input' }, 'Schwelle (1–254)'),
      h('div', { class: 'slider-row' }, thresholdRange, thresholdInput),
    ),
  );
  densityInput.id = 'density-input';
  thresholdInput.id = 'threshold-input';

  function renderPrintTuning() {
    const { density, threshold } = store.state.template.print;
    if (document.activeElement !== densityInput) {
      densityInput.value = String(density);
      densityRange.value = String(density);
      densityInput.classList.remove('invalid');
    }
    if (document.activeElement !== thresholdInput) {
      thresholdInput.value = String(threshold);
      thresholdRange.value = String(threshold);
      thresholdInput.classList.remove('invalid');
    }
  }

  // ---- overrides (mounted inside Einstellungen tab) --------------------------

  const setOverride = (patch) => {
    store.setSettings(patch);
    onProfileChange();
  };
  const taskNames = globalThis.niimbluelib?.printTaskNames ?? [];
  const overridesSection = h('div', { class: 'panel-section' },
    h('h3', {}, 'Drucker-Vorgaben (Hardware)'),
    h('div', { class: 'form' },
      h('label', { class: 'field' }, h('span', {}, 'Druckaufgabe'), select(
        [['', 'Automatisch'], ...taskNames.map((n) => [n, n])],
        settings().taskType ?? '',
        (v) => setOverride({ taskType: v }),
        { name: 'taskType' },
      )),
      h('label', { class: 'field' }, h('span', {}, 'Druckrichtung'), select(
        [['', 'Automatisch'], ['top', 'top (B1, B21)'], ['left', 'left (D11, D110)']],
        settings().printDirection ?? '',
        (v) => setOverride({ printDirection: v }),
        { name: 'printDirection' },
      )),
      h('label', { class: 'field wide' }, h('span', {}, 'Druckkopfbreite (px, leer = automatisch)'), h('input', {
        type: 'number', name: 'printheadPx', min: 8, step: 8, value: settings().printheadPx ?? '',
        onchange: (e) => setOverride({ printheadPx: e.target.valueAsNumber > 0 ? e.target.valueAsNumber : null }),
      })),
    ),
  );

  // ---- carrier layout (mounted inside Etikett tab) ---------------------------

  const layoutHost = layoutMount || h('div');
  function updateLayout(patch) {
    store.update((template) => { template.layout = { ...template.layout, ...patch }; });
  }
  function renderLayout() {
    const template = store.state.template;
    const layout = template.layout ?? { mode: 'single' };

    const numberInput = (labelText, key, value, min = 0, step = 0.1) => h('label', { class: 'field' },
      h('span', {}, labelText),
      h('input', {
        type: 'number', value, min, step,
        name: `layout-${key}`,
        onchange: (e) => {
          const next = e.target.valueAsNumber;
          if (!Number.isFinite(next)) return;
          if (key.startsWith('margin-')) {
            const side = key.slice('margin-'.length);
            updateLayout({ margin: { ...(store.state.template.layout?.margin ?? {}), [side]: next } });
          } else {
            updateLayout({ [key]: key === 'rows' || key === 'columns' ? Math.max(1, Math.round(next)) : next });
          }
        },
      }),
    );
    const calculated = calculateLayout(template.label, layout);
    const previewTemplate = structuredClone(template);
    previewTemplate.layout = calculated.layout;
    let preview = h('p', { class: 'help' }, 'Mehrfachmodus aktivieren, um die Trägerfläche vorzuschauen.');
    if (layout.mode === 'multiple' && !calculated.errors.length) {
      const page = {
        carrierIndex: 1,
        slots: calculated.slots.map((slot, index) => ({
          ...slot,
          item: { data: store.activeData() ?? {}, copies: 1, label: `#${index + 1}` },
        })),
      };
      preview = renderCarrierCanvas(previewTemplate, page, null, 'top', {
        binarize: true,
        guides: layout.showGuides,
      });
    }

    const wizardCount = layout.mode === 'multiple' ? Math.max(1, layout.rows * layout.columns) : 1;
    const wizardRotation = layout.rotationDeg === 0 || layout.rotationDeg === 90 ? String(layout.rotationDeg) : 'auto';
    const variants = planCarrierLayouts({
      widthMm: layout.carrierWidthMm,
      heightMm: layout.carrierHeightMm,
      gapXmm: layout.gapXmm,
      gapYmm: layout.gapYmm,
      margin: layout.margin,
    }, wizardCount, wizardRotation, template.label, template.label.dpi);
    const selectedVariant = variants.selected;
    const resultLine = selectedVariant
      ? `${wizardCount} Etiketten · ${selectedVariant.rows} × ${selectedVariant.columns} · je ${selectedVariant.widthMm} × ${selectedVariant.heightMm} mm`
        + (selectedVariant.factor !== null ? ` · Entwurf wird auf ${Math.round(selectedVariant.factor * 100)} % skaliert` : '')
      : 'Keine gültige Anordnung für dieses Trägerformat.';
    const convertButton = h('button', {
      type: 'button', class: 'primary',
      disabled: !selectedVariant,
      onclick: () => {
        if (!selectedVariant) return;
        const next = scaleTemplate(template, selectedVariant.factor, { x: 0, y: 0 }, {
          widthMm: selectedVariant.rotationDeg === 90 ? selectedVariant.heightMm : selectedVariant.widthMm,
          heightMm: selectedVariant.rotationDeg === 90 ? selectedVariant.widthMm : selectedVariant.heightMm,
        });
        next.layout = { ...selectedVariant.layout, mode: 'multiple' };
        store.replaceTemplate(next);
        toast('Entwurf auf die Trägeranordnung umgerechnet');
        renderLayout();
      },
    }, 'Entwurf umrechnen');
    const upscaleButton = h('button', {
      type: 'button',
      onclick: () => {
        const factor = Math.min(
          template.layout.carrierWidthMm / template.label.widthMm,
          template.layout.carrierHeightMm / template.label.heightMm,
        );
        const next = scaleTemplate(template, factor, { x: 0, y: 0 }, {
          widthMm: template.layout.carrierWidthMm,
          heightMm: template.layout.carrierHeightMm,
        });
        next.layout = { ...next.layout, mode: 'single', rows: 1, columns: 1, rotationDeg: 0 };
        store.replaceTemplate(next);
        toast('Entwurf auf Trägergröße hochskaliert');
        renderLayout();
      },
    }, 'Auf Trägergröße hochskalieren');

    layoutHost.replaceChildren(...[
      h('h3', {}, 'Druckanordnung'),
      h('div', { class: 'form' },
        h('label', { class: 'field wide' }, h('span', {}, 'Modus'), select(
          [['single', 'Ein Etikett pro Druckseite'], ['multiple', 'Mehrere pro Trägerfläche']],
          layout.mode,
          (mode) => updateLayout({ mode }),
          { name: 'layout-mode' },
        )),
        layout.mode === 'multiple' && numberInput('Trägerbreite (mm)', 'carrierWidthMm', layout.carrierWidthMm, 1),
        layout.mode === 'multiple' && numberInput('Trägerhöhe (mm)', 'carrierHeightMm', layout.carrierHeightMm, 1),
        layout.mode === 'multiple' && h('label', { class: 'field' }, h('span', {}, 'Anzahl'),
          h('input', { type: 'number', name: 'layout-count', min: 1, max: 5, step: 1, value: wizardCount,
            onchange: (e) => {
              const count = Math.max(1, Math.min(5, Math.round(e.target.valueAsNumber) || 1));
              const variantsForCount = planCarrierLayouts({
                widthMm: layout.carrierWidthMm, heightMm: layout.carrierHeightMm,
                gapXmm: layout.gapXmm, gapYmm: layout.gapYmm, margin: layout.margin,
              }, count, 'auto', template.label, template.label.dpi);
              const chosen = variantsForCount.selected;
              if (chosen) updateLayout(chosen.layout);
            },
          })),
        layout.mode === 'multiple' && h('label', { class: 'field' }, h('span', {}, 'Drehung'), select(
          [['auto', 'Auto'], ['0', '0°'], ['90', '90°']],
          wizardRotation,
          (rotation) => {
            if (rotation === 'auto') updateLayout({ rotationDeg: 0 });
            else updateLayout({ rotationDeg: Number(rotation) });
          },
          { name: 'layout-rotation' },
        )),
      ),
      layout.mode === 'multiple' && h('p', { class: 'help' }, resultLine),
      layout.mode === 'multiple' && selectedVariant?.warnings.map((warning) => h('div', { class: 'warning' }, warning)),
      layout.mode === 'multiple' && h('div', { class: 'buttons' }, convertButton,
        wizardCount === 1 && upscaleButton),
      layout.mode === 'multiple' && h('details', { class: 'wide' },
        h('summary', {}, 'Erweitert'),
        h('div', { class: 'form' },
          numberInput('Reihen', 'rows', layout.rows, 1, 1),
          numberInput('Spalten', 'columns', layout.columns, 1, 1),
          numberInput('Abstand X (mm)', 'gapXmm', layout.gapXmm),
          numberInput('Abstand Y (mm)', 'gapYmm', layout.gapYmm),
          ...['top', 'right', 'bottom', 'left'].map((side) => numberInput(
            `Rand ${side === 'top' ? 'oben' : side === 'right' ? 'rechts' : side === 'bottom' ? 'unten' : 'links'} (mm)`,
            `margin-${side}`, layout.margin?.[side] ?? 0,
          )),
          h('label', { class: 'check wide' }, h('input', {
            type: 'checkbox', name: 'layout-showGuides', checked: Boolean(layout.showGuides),
            onchange: (e) => updateLayout({ showGuides: e.target.checked }),
          }), 'Trennlinien nur als Vorschau'),
        )),
      layout.mode === 'multiple' && h('div', { class: 'carrier-preview' }, preview),
      layout.mode === 'multiple' && h('div', { class: 'warning' },
        'Nur für eine durchgehend bedruckbare Rolle/Fläche. Vorgestanzte Einzel-Etiketten werden nicht geteilt.'),
      layout.mode === 'multiple' && calculated.errors.map((error) => h('div', { class: 'warning' }, error)),
    ].flat().filter(Boolean));
  }

  // ---- calibration ------------------------------------------------------------

  const calibrationTitle = h('p', { class: 'help' });
  const calibrationInputs = CALIBRATION_FIELDS.map(([key, text, step]) => {
    const input = h('input', {
      type: 'number', step: String(step), name: key, dataset: { step },
      onchange: () => {
        const value = input.valueAsNumber;
        if (!Number.isFinite(value) || (key.startsWith('scale') && value <= 0)) {
          renderCalibration();
          return;
        }
        const profile = getPrintProfile();
        storeCalibration({ ...profile.calibration, [key]: value });
      },
    });
    return { key, input, node: h('label', { class: 'field' }, h('span', {}, text), input) };
  });
  const calibrationPreview = h('div', { class: 'calibration-preview' });

  function storeCalibration(calibration) {
    if (!saveCalibration(storage, getPrintProfile().model, calibrationLabel(), calibration)) {
      toast('Kalibrierung konnte nicht gespeichert werden', 'error');
    }
    renderCalibration();
    onProfileChange();
  }

  const testCanvas = (direction, profile) => fitToPrinthead(
    renderCalibrationCanvas(label(), profile.calibration, direction), direction, profile.printheadPx,
  );

  function renderCalibration() {
    const profile = getPrintProfile();
    calibrationTitle.textContent = `Profil: ${profile.model ?? 'Standard'} · ${calibrationLabel().widthMm}×${calibrationLabel().heightMm} mm (wird nicht in der Vorlage gespeichert)`;
    for (const { key, input } of calibrationInputs) {
      if (document.activeElement !== input) input.value = profile.calibration[key];
    }
    if (calibrationPreview.childElementCount) calibrationPreview.replaceChildren(testCanvas(profile.printDirection, profile));
  }

  // ---- printing ----------------------------------------------------------------

  async function run(entries) {
    if (!adapter.connected) {
      if (adapter.canReconnectNow()) {
        try {
          statusHost.replaceChildren(h('p', {}, 'Verbinde automatisch …'));
          await adapter.reconnectNow();
        } catch (e) {
          statusSignature = null;
          renderStatus();
          toast(`Automatische Verbindung fehlgeschlagen: ${e?.message ?? e}`, 'error');
          return;
        }
      } else {
        toast('Bitte zuerst einen Drucker verbinden', 'error');
        return;
      }
    }
    if (adapter.printing) {
      toast('Es läuft bereits ein Druckauftrag', 'error');
      return;
    }
    const profile = getPrintProfile();
    control = createJobControl();
    const running = job;
    renderJob();
    try {
      await ensureTemplateSvgRasters(running.template);
      await adapter.print({
        job: running,
        entries,
        control,
        taskType: profile.taskType,
        printDirection: profile.printDirection,
        density: running.template.print.density,
        render: running.render,
        onUpdate: renderJob,
      });
      if (running.status === 'done') toast('Druckauftrag abgeschlossen');
      if (running.status === 'error') toast(`Druckfehler: ${running.error}`, 'error');
    } catch (e) {
      toast(e?.message ?? String(e), 'error');
    } finally {
      control = null;
      renderStatus();
      renderJob();
    }
  }

  /** Starts a new job with a snapshot of the template, so later edits do not change it. */
  function printItems(items) {
    if (adapter.printing) {
      toast('Es läuft bereits ein Druckauftrag', 'error');
      return;
    }
    if (!items.length) {
      toast('Keine Etiketten ausgewählt', 'error');
      return;
    }
    if (!adapter.connected && !adapter.canReconnectNow()) {
      toast('Bitte zuerst einen Drucker verbinden', 'error');
      return;
    }
    const template = structuredClone(store.state.template);
    let printItemsSnapshot = items.map((i) => structuredClone(i));
    if (hasSystemPlaceholders(template)) printItemsSnapshot = createSeriesItems(printItemsSnapshot);
    if (template.layout?.mode === 'multiple') {
      const calculated = calculateLayout(template.label, template.layout);
      if (calculated.errors.length) {
        toast(calculated.errors.join(' '), 'error');
        return;
      }
      const packed = packSeries(printItemsSnapshot, template.label, template.layout);
      if (packed.errors?.length) {
        toast(packed.errors.join(' '), 'error');
        return;
      }
      const profile = getPrintProfile();
      const carrierAxis = profile.printDirection === 'left'
        ? template.layout.carrierHeightMm
        : template.layout.carrierWidthMm;
      const carrierAxisPx = Math.round((carrierAxis * template.label.dpi) / 25.4);
      if (profile.printheadPx && carrierAxisPx > profile.printheadPx) {
        toast(`Die Trägerachse (${carrierAxis} mm) ist breiter als der Druckkopf (${profile.printheadPx} px). Das Layout wird vor Beschneidung abgelehnt.`, 'error');
        return;
      }
      printItemsSnapshot = packed.pages.map((page) => ({
        data: {},
        copies: 1,
        label: `Trägerfläche ${page.carrierIndex} · ${page.slots.filter((slot) => slot.item).length}/${page.slots.length} Etiketten`,
        page,
      }));
      if (!printItemsSnapshot.length) {
        toast('Keine Etiketten ausgewählt', 'error');
        return;
      }
    }
    job = createJob(printItemsSnapshot, { template, render: renderForPrint(template) });
    run(job.entries);
  }

  function printCurrentLabel() {
    printItems([{ data: store.activeData() ?? {}, copies: copiesInput.valueAsNumber || 1, label: 'Aktuelles Etikett' }]);
  }

  function printTestPage() {
    const template = structuredClone(store.state.template);
    job = createJob([{ data: {}, copies: 1, label: 'Kalibrierungs-Testdruck' }], {
      template,
      render: (item, direction) => testCanvas(direction, getPrintProfile()),
    });
    run(job.entries);
  }

  // Built once: status updates arrive every few seconds and must not reset inputs.
  const copiesInput = h('input', {
    type: 'number', min: 1, max: 999, value: 1, class: 'narrow', name: 'copies',
    onchange: (e) => {
      e.target.value = Math.max(1, Math.min(999, Math.round(e.target.valueAsNumber) || 1));
    },
  });
  const printCurrent = h('button', {
    type: 'button', class: 'primary',
    onclick: printCurrentLabel,
  }, 'Aktuelles Etikett drucken');
  const printSelected = h('button', { type: 'button', onclick: () => printItems(getBatchItems()) }, 'Ausgewählte drucken');
  const testPrint = h('button', { type: 'button', onclick: printTestPage }, 'Testdruck');

  const printButtons = h('div', { class: 'buttons' }, h('label', {}, 'Kopien ', copiesInput), printCurrent, printSelected);
  const testButtons = h('div', { class: 'buttons' },
    testPrint,
    h('button', {
      type: 'button',
      onclick: () => {
        const profile = getPrintProfile();
        if (calibrationPreview.childElementCount) calibrationPreview.replaceChildren();
        else calibrationPreview.replaceChildren(testCanvas(profile.printDirection, profile));
      },
    }, 'Testbild anzeigen'),
    h('button', { type: 'button', onclick: () => storeCalibration({ ...DEFAULT_CALIBRATION }) }, 'Zurücksetzen'),
  );

  function renderActions() {
    const canPrint = adapter.connected || adapter.canReconnectNow();
    for (const button of [printCurrent, printSelected, testPrint]) {
      button.disabled = !canPrint || adapter.printing;
      button.title = adapter.connected
        ? ''
        : (canPrint ? 'Verbindet bei Bedarf automatisch vor dem Druck' : 'Erst einen Drucker verbinden');
    }
  }

  // ---- job protocol (compact cards, no horizontal scrolling) -----------------

  const jobHost = h('div', { class: 'job' });

  function renderJob() {
    if (!job) {
      jobHost.replaceChildren(h('p', { class: 'help' }, 'Noch kein Druckauftrag.'));
      return;
    }
    const running = adapter.printing;
    const pending = pendingEntries(job);
    const failed = failedEntries(job);
    const finished = job.entries.filter((e) => e.status === 'printed' || e.status === 'sent').length;

    const actions = running
      ? [
        h('button', { type: 'button', disabled: !control || Boolean(control.stopRequested), onclick: () => { control.pause(); renderJob(); } }, 'Pause'),
        h('button', { type: 'button', class: 'danger', onclick: () => { control?.abort(); renderJob(); } }, 'Abbrechen'),
      ]
      : [
        failed.length && h('button', { type: 'button', onclick: () => run(failed) }, 'Fehlgeschlagenes Etikett wiederholen'),
        pending.length && h('button', { type: 'button', class: 'primary', onclick: () => run(pending) },
          failed.length ? 'Ab nächstem Etikett fortsetzen' : 'Fortsetzen'),
      ].filter(Boolean);

    jobHost.replaceChildren(...[
      h('p', { class: `state job-${job.status}` }, `${job.id}: ${JOB_LABELS[job.status]} · ${finished}/${job.entries.length}`),
      control?.stopRequested === 'pause' && h('p', { class: 'help' }, 'Pausiert nach der laufenden Seite …'),
      job.error && h('div', { class: 'warning' }, job.error),
      h('progress', { max: job.entries.length, value: finished }),
      actions.length && h('div', { class: 'buttons' }, actions),
      h('ul', { class: 'job-list' }, job.entries.map((entry) => h('li', {
        class: `job-entry entry-${entry.status}`,
        title: entry.error ?? '',
      },
        h('div', { class: 'job-entry-top' },
          h('span', { class: 'job-entry-title' }, `#${entry.pageIndex} · ${entry.item.label}`),
          !running && entry.status !== 'pending' && h('button', {
            type: 'button',
            class: 'job-entry-retry',
            'aria-label': `Seite ${entry.pageIndex} erneut drucken`,
            title: 'Dieses Etikett erneut drucken',
            onclick: () => run([entry]),
          }, '↻'),
        ),
        h('div', { class: 'job-entry-meta' },
          h('span', {}, `${entry.sentQuantity}/${entry.item.copies} gesendet`),
          h('span', {}, STATUS_LABELS[entry.status]),
        ),
      ))),
    ].filter(Boolean));
  }

  const stickyHeader = h('div', { class: 'printer-sticky' },
    h('h2', {}, 'Drucken'),
    connectButtons,
    printButtons,
  );

  const connectionDetails = h('div', { class: 'panel-section-plain' },
    autoConnectToggle,
    statusHost,
  );

  const jobSection = h('details', { class: 'panel-section', open: true },
    h('summary', {}, 'Job-Protokoll'),
    jobHost,
  );

  const calibrationSection = h('details', { class: 'panel-section' },
    h('summary', {}, 'Kalibrierung'),
    calibrationTitle,
    h('div', { class: 'form' }, calibrationInputs.map((c) => c.node)),
    testButtons,
    calibrationPreview,
  );

  host.append(
    stickyHeader,
    connectionDetails,
    printTuning,
    jobSection,
    calibrationSection,
  );

  if (overridesMount) overridesMount.append(overridesSection);
  if (diagnosticsMount) diagnosticsMount.append(diagnostics);
  else host.append(diagnostics);

  adapter.subscribe((type) => {
    if (type === 'progress') return;
    renderStatus();
    if (type === 'connection') {
      renderCalibration();
      renderJob();
      onProfileChange();
    }
  });

  window.addEventListener('beforeunload', (event) => {
    if (adapter.printing) event.preventDefault();
  });

  renderStatus();
  renderPrintTuning();
  renderCalibration();
  renderLayout();
  renderJob();
  if (settings().btAutoConnect) {
    adapter.setAutoConnect(true);
  }

  return {
    getPrintProfile,
    printItems,
    printCurrent: printCurrentLabel,
    layoutHost,
    refresh() {
      renderStatus();
      renderPrintTuning();
      renderCalibration();
      renderLayout();
    },
  };
}
