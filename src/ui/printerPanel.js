/** Printer connection, print actions, print tuning, calibration and job protocol. */
import { createJob, createJobControl, pendingEntries, failedEntries } from '../printer/niimbotAdapter.js';
import { t } from '../i18n/index.js';
import { renderPrintCanvas, renderCalibrationCanvas, renderCarrierCanvas, fitToPrinthead, DEFAULT_CALIBRATION } from '../render/printCanvas.js';
import { ensureTemplateSvgRasters } from '../render/svgRaster.js';
import { calculateLayout, packSeries, planCarrierLayouts, scaleTemplate } from '../model/layout.js';
import { createSeriesItems, hasSystemPlaceholders } from '../data/merge.js';
import { loadCalibration, saveCalibration } from '../state.js';
import { h, select, toast } from './dom.js';

const CALIBRATION_FIELDS = [
  ['offsetXMm', 0.1],
  ['offsetYMm', 0.1],
  ['rotationDeg', 0.1],
  ['scaleX', 0.001],
  ['scaleY', 0.001],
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
  let diagnosticsHasRun = false;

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
  const autoConnectLabel = h('span', {}, t('printer.autoConnect'));
  const autoConnectToggle = h('div', { class: 'buttons' },
    h('label', { class: 'check' }, autoConnectInput, autoConnectLabel),
  );
  const diagnosticsSummary = h('summary', {}, t('printer.diagnosticsHeading'));
  const diagnosticsHelp = h('p', { class: 'help' }, t('printer.diagnosticsHelp'));
  const diagnosticsOutput = h('textarea', {
    readOnly: true,
    rows: 10,
    name: 'btDiagnostics',
    'aria-label': t('printer.diagnosticsAria'),
    value: t('printer.diagnosticsEmpty'),
  });
  const diagnosticsButton = h('button', {
    type: 'button',
    dataset: { tooltipKey: 'actions.diagnostics-refresh' },
    onclick: async () => {
      diagnosticsHasRun = true;
      diagnosticsButton.disabled = true;
      diagnosticsOutput.value = t('printer.diagnosticsRunning');
      try {
        diagnosticsOutput.value = JSON.stringify(await adapter.getBluetoothDiagnostics(), null, 2);
      } catch (e) {
        diagnosticsOutput.value = t('printer.diagnosticsFailed', { error: `${e?.name || 'Error'}: ${e?.message ?? e}` });
      } finally {
        diagnosticsButton.disabled = false;
      }
    },
  }, t('printer.diagnosticsButton'));
  const diagnostics = h('details', { class: 'bluetooth-diagnostics panel-section' },
    diagnosticsSummary,
    diagnosticsHelp,
    diagnosticsButton,
    diagnosticsOutput,
  );

  async function connect(transport) {
    try {
      connectButtons.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      statusHost.replaceChildren(h('p', {}, t('printer.connecting')));
      await adapter.connect(transport);
      toast(t('printer.connectedToast'));
    } catch (e) {
      toast(e?.name === 'NotFoundError' ? t('printer.noDeviceSelected') : t('printer.connectFailed', { error: e?.message ?? e }), 'error');
    } finally {
      statusSignature = null;
      renderStatus();
    }
  }

  async function reconnectSaved() {
    try {
      connectButtons.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      statusHost.replaceChildren(h('p', {}, t('printer.autoConnecting')));
      await adapter.reconnectNow();
      toast(t('printer.connectedToast'));
    } catch (e) {
      toast(t('printer.reconnectFailed', { error: e?.message ?? e }), 'error');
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
    if (!available.secure) notes.push(t('printer.noSecureContext'));
    if (available.secure && !available.bluetooth && !available.serial) {
      notes.push(t('printer.noWebApi'));
    }
    if (auto.enabled && !info) {
      if (auto.state === 'needs-flag') {
        notes.push(t('printer.needsFlag'));
      } else if (auto.state === 'needs-pairing' && auto.savedDevice) {
        notes.push(t('printer.needsPairing', { name: auto.savedDevice.name || auto.savedDevice.id }));
      }
    }

    const canManualReconnect = !info && Boolean(auto.savedDevice) && !auto.connecting
      && available.bluetooth && auto.state !== 'needs-flag' && auto.state !== 'needs-pairing'
      && (available.bluetoothAutoReconnect || Boolean(adapter.bluetoothDevice));
    connectButtons.replaceChildren(...(info
      ? [h('button', {
        type: 'button',
        dataset: { tooltipKey: 'actions.disconnect' },
        onclick: () => adapter.disconnect(),
        disabled: adapter.printing,
      }, t('printer.disconnect'))]
      : [
        h('button', {
          type: 'button',
          class: 'primary',
          dataset: { tooltipKey: 'actions.connect-bt' },
          disabled: !available.bluetooth || auto.connecting,
          onclick: () => connect('bluetooth'),
        }, t('printer.connectBt')),
        h('button', {
          type: 'button',
          dataset: { tooltipKey: 'actions.connect-serial' },
          disabled: !available.serial || auto.connecting,
          onclick: () => connect('serial'),
        }, t('printer.connectSerial')),
        canManualReconnect && h('button', {
          type: 'button',
          dataset: { tooltipKey: 'actions.reconnect-now' },
          onclick: reconnectSaved,
        }, t('printer.reconnectNow')),
      ].filter(Boolean)));

    const rows = info ? [
      [t('printer.infoLabels.device'), info.deviceName || '–'],
      [t('printer.infoLabels.model'), info.model],
      [t('printer.infoLabels.dpi'), info.dpi ? `${info.dpi} dpi` : '–'],
      [t('printer.infoLabels.direction'), info.printDirection ?? '–'],
      [t('printer.infoLabels.printhead'), info.printheadPx ? `${info.printheadPx} px` : '–'],
      [t('printer.infoLabels.taskType'), info.taskType ?? t('printer.unknownTaskType')],
      info.battery !== null && [t('printer.infoLabels.battery'), `${info.battery} %`],
      info.lidClosed !== null && [t('printer.infoLabels.lid'), t(info.lidClosed ? 'printer.lidClosed' : 'printer.lidOpen')],
      info.rfid?.tagPresent && [t('printer.infoLabels.rfid'), info.rfid.barCode || info.rfid.serialNumber || t('printer.rfidDetected')],
    ].filter(Boolean) : [];

    let stateText = t('printer.disconnected');
    let pillState = 'off';
    let pillText = t('printer.pillDisconnected');
    if (info) {
      stateText = t('printer.connected');
      pillState = 'connected';
      pillText = info.deviceName || info.model || t('printer.pillConnected');
    } else if (auto.enabled && auto.connecting) {
      stateText = auto.savedDevice?.name
        ? t('printer.autoConnectingNamed', { name: auto.savedDevice.name })
        : t('printer.autoConnecting');
      pillState = 'connecting';
      pillText = t('printer.pillConnecting');
    } else if (auto.state === 'waiting') {
      const secs = Math.max(1, Math.round(auto.delayMs / 1000));
      stateText = t('printer.waiting', {
        name: auto.savedDevice?.name || t('printer.btPrinterFallback'),
        attempt: auto.attempt,
        secs,
      });
      pillState = 'connecting';
      pillText = t('printer.pillWaiting');
    } else if (auto.enabled && auto.paused) {
      stateText = t('printer.disconnectedPaused');
    }

    const savedRow = !info && auto.savedDevice && h('div', { class: 'buttons help' },
      h('span', {}, t('printer.savedDevice', { name: auto.savedDevice.name || auto.savedDevice.id })),
      h('button', {
        type: 'button',
        dataset: { tooltipKey: 'actions.forget-device' },
        disabled: auto.connecting,
        onclick: () => adapter.forgetBluetoothDevice(),
      }, t('printer.forget')),
    );
    const setupHelp = !info && auto.enabled && !auto.savedDevice
      && h('p', { class: 'help' }, t('printer.setupHelp'));

    const dpiMismatch = info?.dpi && info.dpi !== label().dpi;
    statusHost.replaceChildren(...[
      h('p', { class: `state ${info ? 'on' : 'off'}` }, stateText),
      savedRow,
      setupHelp,
      rows.length && h('dl', {}, rows.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
      dpiMismatch && h('div', { class: 'warning' },
        t('printer.dpiMismatch', { templateDpi: label().dpi, printerDpi: info.dpi }),
        h('button', {
          type: 'button',
          dataset: { tooltipKey: 'actions.switch-dpi' },
          onclick: () => store.update((tpl) => { tpl.label.dpi = info.dpi; }),
        }, t('printer.switchDpi', { dpi: info.dpi }))),
      ...notes.map((n) => h('div', { class: 'warning' }, n)),
    ].filter(Boolean));

    onStatusChange?.({
      state: pillState,
      text: pillText,
      canPrint: adapter.connected || adapter.canReconnectNow(),
      printing: adapter.printing,
    });
  }

  // ---- print tuning (density & threshold sliders) ------------------------------

  const densityRange = h('input', {
    type: 'range', min: 1, max: 5, step: 1, name: 'density-range', 'aria-label': t('printer.densityRangeAria'),
    oninput: (e) => {
      const value = Number(e.target.value);
      densityInput.value = String(value);
      store.update((tpl) => { tpl.print.density = value; }, { coalesce: 'density' });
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
      store.update((tpl) => { tpl.print.density = v; }, { coalesce: 'density' });
    },
    onblur: () => { densityInput.classList.remove('invalid'); renderPrintTuning(); },
  });

  const thresholdRange = h('input', {
    type: 'range', min: 1, max: 254, step: 1, name: 'threshold-range', 'aria-label': t('printer.thresholdRangeAria'),
    oninput: (e) => {
      const value = Number(e.target.value);
      thresholdInput.value = String(value);
      store.update((tpl) => { tpl.print.threshold = value; }, { coalesce: 'threshold' });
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
      store.update((tpl) => { tpl.print.threshold = v; }, { coalesce: 'threshold' });
    },
    onblur: () => { thresholdInput.classList.remove('invalid'); renderPrintTuning(); },
  });

  const tuningHeading = h('h3', {}, t('printer.tuningHeading'));
  const densityLabelEl = h('label', { for: 'density-input' }, t('printer.densityLabel'));
  const thresholdLabelEl = h('label', { for: 'threshold-input' }, t('printer.thresholdLabel'));
  const printTuning = h('div', { class: 'panel-section-plain' },
    tuningHeading,
    h('div', { class: 'setting' },
      densityLabelEl,
      h('div', { class: 'slider-row' }, densityRange, densityInput),
    ),
    h('div', { class: 'setting' },
      thresholdLabelEl,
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

  // ---- overrides (mounted inside Settings tab) --------------------------

  const setOverride = (patch) => {
    store.setSettings(patch);
    onProfileChange();
  };
  const taskNames = globalThis.niimbluelib?.printTaskNames ?? [];
  const overridesHeading = h('h3', {}, t('printer.overridesHeading'));
  const taskTypeLabelEl = h('span', {}, t('printer.taskTypeLabel'));
  const taskTypeSelect = select(
    [['', t('common.auto')], ...taskNames.map((n) => [n, n])],
    settings().taskType ?? '',
    (v) => setOverride({ taskType: v }),
    { name: 'taskType' },
  );
  const printDirLabelEl = h('span', {}, t('printer.printDirectionLabel'));
  const printDirSelect = select(
    [['', t('common.auto')], ['top', t('printer.dirTop')], ['left', t('printer.dirLeft')]],
    settings().printDirection ?? '',
    (v) => setOverride({ printDirection: v }),
    { name: 'printDirection' },
  );
  const printheadLabelEl = h('span', {}, t('printer.printheadPxLabel'));
  const overridesSection = h('div', { class: 'panel-section' },
    overridesHeading,
    h('div', { class: 'form' },
      h('label', { class: 'field' }, taskTypeLabelEl, taskTypeSelect),
      h('label', { class: 'field' }, printDirLabelEl, printDirSelect),
      h('label', { class: 'field wide' }, printheadLabelEl, h('input', {
        type: 'number', name: 'printheadPx', min: 8, step: 8, value: settings().printheadPx ?? '',
        onchange: (e) => setOverride({ printheadPx: e.target.valueAsNumber > 0 ? e.target.valueAsNumber : null }),
      })),
    ),
  );

  // ---- carrier layout (mounted inside Label tab) ---------------------------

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
    let preview = h('p', { class: 'help' }, t('printer.layoutPreviewEmpty'));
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
      ? t('printer.layoutSummary', {
        count: wizardCount,
        rows: selectedVariant.rows,
        columns: selectedVariant.columns,
        w: selectedVariant.widthMm,
        h: selectedVariant.heightMm,
      }) + (selectedVariant.factor !== null ? t('printer.layoutSummaryScale', { pct: Math.round(selectedVariant.factor * 100) }) : '')
      : t('printer.layoutNone');
    const convertButton = h('button', {
      type: 'button',
      class: 'primary',
      dataset: { tooltipKey: 'actions.layout-convert' },
      disabled: !selectedVariant,
      onclick: () => {
        if (!selectedVariant) return;
        const next = scaleTemplate(template, selectedVariant.factor, { x: 0, y: 0 }, {
          widthMm: selectedVariant.rotationDeg === 90 ? selectedVariant.heightMm : selectedVariant.widthMm,
          heightMm: selectedVariant.rotationDeg === 90 ? selectedVariant.widthMm : selectedVariant.heightMm,
        });
        next.layout = { ...selectedVariant.layout, mode: 'multiple' };
        store.replaceTemplate(next);
        toast(t('printer.layoutConverted'));
        renderLayout();
      },
    }, t('printer.layoutConvert'));
    const upscaleButton = h('button', {
      type: 'button',
      dataset: { tooltipKey: 'actions.layout-upscale' },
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
        toast(t('printer.layoutUpscaled'));
        renderLayout();
      },
    }, t('printer.layoutUpscale'));

    layoutHost.replaceChildren(...[
      h('h3', {}, t('printer.layoutHeading')),
      h('div', { class: 'form' },
        h('label', { class: 'field wide' }, h('span', {}, t('printer.layoutModeLabel')), select(
          [['single', t('printer.layoutSingle')], ['multiple', t('printer.layoutMultiple')]],
          layout.mode,
          (mode) => updateLayout({ mode }),
          { name: 'layout-mode' },
        )),
        layout.mode === 'multiple' && numberInput(t('printer.carrierWidth'), 'carrierWidthMm', layout.carrierWidthMm, 1),
        layout.mode === 'multiple' && numberInput(t('printer.carrierHeight'), 'carrierHeightMm', layout.carrierHeightMm, 1),
        layout.mode === 'multiple' && h('label', { class: 'field' }, h('span', {}, t('printer.layoutCount')),
          h('input', {
            type: 'number', name: 'layout-count', min: 1, max: 5, step: 1, value: wizardCount,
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
        layout.mode === 'multiple' && h('label', { class: 'field' }, h('span', {}, t('printer.layoutRotation')), select(
          [['auto', t('common.auto')], ['0', '0°'], ['90', '90°']],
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
      layout.mode === 'multiple' && h('div', { class: 'buttons' }, convertButton, wizardCount === 1 && upscaleButton),
      layout.mode === 'multiple' && h('details', { class: 'wide' },
        h('summary', {}, t('printer.layoutAdvanced')),
        h('div', { class: 'form' },
          numberInput(t('printer.layoutRows'), 'rows', layout.rows, 1, 1),
          numberInput(t('printer.layoutColumns'), 'columns', layout.columns, 1, 1),
          numberInput(t('printer.layoutGapX'), 'gapXmm', layout.gapXmm),
          numberInput(t('printer.layoutGapY'), 'gapYmm', layout.gapYmm),
          ...['top', 'right', 'bottom', 'left'].map((side) => numberInput(
            t(`inspector.margins.${side}`),
            `margin-${side}`, layout.margin?.[side] ?? 0,
          )),
          h('label', { class: 'check wide' }, h('input', {
            type: 'checkbox', name: 'layout-showGuides', checked: Boolean(layout.showGuides),
            onchange: (e) => updateLayout({ showGuides: e.target.checked }),
          }), t('printer.layoutGuides')),
        )),
      layout.mode === 'multiple' && h('div', { class: 'carrier-preview' }, preview),
      layout.mode === 'multiple' && h('div', { class: 'warning' }, t('printer.layoutCarrierWarning')),
      layout.mode === 'multiple' && calculated.errors.map((error) => h('div', { class: 'warning' }, error)),
    ].flat().filter(Boolean));
  }

  // ---- calibration ------------------------------------------------------------

  const calibrationTitle = h('p', { class: 'help' });
  const calibrationInputs = CALIBRATION_FIELDS.map(([key, step]) => {
    const labelSpan = h('span', {}, t(`printer.calibrationFields.${key}`));
    const input = h('input', {
      type: 'number',
      step: String(step),
      name: key,
      dataset: { step, tooltipKey: key === 'rotationDeg' ? 'fields.calRotationDeg' : `fields.${key}` },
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
    return { key, labelSpan, input, node: h('label', { class: 'field' }, labelSpan, input) };
  });
  const calibrationPreview = h('div', { class: 'calibration-preview' });

  function storeCalibration(calibration) {
    if (!saveCalibration(storage, getPrintProfile().model, calibrationLabel(), calibration)) {
      toast(t('printer.calibrationSaveError'), 'error');
    }
    renderCalibration();
    onProfileChange();
  }

  const testCanvas = (direction, profile) => fitToPrinthead(
    renderCalibrationCanvas(label(), profile.calibration, direction), direction, profile.printheadPx,
  );

  function renderCalibration() {
    const profile = getPrintProfile();
    calibrationTitle.textContent = t('printer.calibrationProfile', {
      model: profile.model ?? t('printer.calibrationDefault'),
      w: calibrationLabel().widthMm,
      h: calibrationLabel().heightMm,
    });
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
          statusHost.replaceChildren(h('p', {}, t('printer.autoConnecting')));
          await adapter.reconnectNow();
        } catch (e) {
          statusSignature = null;
          renderStatus();
          toast(t('printer.autoConnectFailed', { error: e?.message ?? e }), 'error');
          return;
        }
      } else {
        toast(t('printer.connectFirstError'), 'error');
        return;
      }
    }
    if (adapter.printing) {
      toast(t('printer.alreadyPrintingError'), 'error');
      return;
    }
    const profile = getPrintProfile();
    control = createJobControl();
    const running = job;
    renderJob();
    try {
      await ensureTemplateSvgRasters(running.template);
    } catch (e) {
      const msg = e?.message ?? String(e);
      running.status = 'error';
      running.error = msg;
      toast(msg, 'error');
      control = null;
      renderStatus();
      renderJob();
      return;
    }
    try {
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
      if (running.status === 'done') toast(t('printer.printDone'));
      if (running.status === 'error') toast(t('printer.printError', { error: running.error }), 'error');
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
      toast(t('printer.alreadyPrintingError'), 'error');
      return;
    }
    if (!items.length) {
      toast(t('printer.noneSelectedError'), 'error');
      return;
    }
    if (!adapter.connected && !adapter.canReconnectNow()) {
      toast(t('printer.connectFirstError'), 'error');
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
        toast(t('printer.carrierTooWideError', { mm: carrierAxis, px: profile.printheadPx }), 'error');
        return;
      }
      printItemsSnapshot = packed.pages.map((page) => ({
        data: {},
        copies: 1,
        label: t('printer.carrierJobLabel', {
          index: page.carrierIndex,
          used: page.slots.filter((slot) => slot.item).length,
          total: page.slots.length,
        }),
        page,
      }));
      if (!printItemsSnapshot.length) {
        toast(t('printer.noneSelectedError'), 'error');
        return;
      }
    }
    job = createJob(printItemsSnapshot, { template, render: renderForPrint(template) });
    run(job.entries);
  }

  function printCurrentLabel() {
    printItems([{ data: store.activeData() ?? {}, copies: copiesInput.valueAsNumber || 1, label: t('printer.currentLabelName') }]);
  }

  function printTestPage() {
    const template = structuredClone(store.state.template);
    job = createJob([{ data: {}, copies: 1, label: t('printer.testPrintName') }], {
      template,
      render: (item, direction) => testCanvas(direction, getPrintProfile()),
    });
    run(job.entries);
  }

  // Built once: status updates arrive every few seconds and must not reset inputs.
  const copiesLabelText = h('span', {}, `${t('printer.copiesLabel')} `);
  const copiesInput = h('input', {
    type: 'number', min: 1, max: 999, value: 1, class: 'narrow', name: 'copies',
    onchange: (e) => {
      e.target.value = Math.max(1, Math.min(999, Math.round(e.target.valueAsNumber) || 1));
    },
  });
  const printCurrent = h('button', {
    type: 'button',
    class: 'primary',
    dataset: { tooltipKey: 'actions.print-current' },
    onclick: printCurrentLabel,
  }, t('printer.printCurrent'));
  const printSelected = h('button', {
    type: 'button',
    dataset: { tooltipKey: 'actions.batch-print-selected' },
    onclick: () => printItems(getBatchItems()),
  }, t('printer.printSelected'));
  const testPrint = h('button', {
    type: 'button',
    dataset: { tooltipKey: 'actions.test-print' },
    onclick: printTestPage,
  }, t('printer.testPrint'));
  const testPreviewBtn = h('button', {
    type: 'button',
    dataset: { tooltipKey: 'actions.test-preview' },
    onclick: () => {
      const profile = getPrintProfile();
      if (calibrationPreview.childElementCount) calibrationPreview.replaceChildren();
      else calibrationPreview.replaceChildren(testCanvas(profile.printDirection, profile));
    },
  }, t('printer.testPreviewToggle'));
  const resetCalBtn = h('button', {
    type: 'button',
    dataset: { tooltipKey: 'actions.reset-calibration' },
    onclick: () => storeCalibration({ ...DEFAULT_CALIBRATION }),
  }, t('printer.resetCalibration'));

  const printButtons = h('div', { class: 'buttons' }, h('label', {}, copiesLabelText, copiesInput), printCurrent, printSelected);
  const testButtons = h('div', { class: 'buttons' }, testPrint, testPreviewBtn, resetCalBtn);

  function renderActions() {
    const canPrint = adapter.connected || adapter.canReconnectNow();
    for (const button of [printCurrent, printSelected, testPrint]) {
      button.disabled = !canPrint || adapter.printing;
      button.title = adapter.connected
        ? ''
        : t(canPrint ? 'printer.actionTitleAuto' : 'printer.actionTitleConnect');
    }
  }

  // ---- job protocol (compact cards, no horizontal scrolling) -----------------

  const jobHost = h('div', { class: 'job' });

  function renderJob() {
    if (!job) {
      jobHost.replaceChildren(h('p', { class: 'help' }, t('printer.jobEmpty')));
      return;
    }
    const running = adapter.printing;
    const pending = pendingEntries(job);
    const failed = failedEntries(job);
    const finished = job.entries.filter((e) => e.status === 'printed' || e.status === 'sent').length;

    const actions = running
      ? [
        h('button', {
          type: 'button',
          dataset: { tooltipKey: 'actions.job-pause' },
          disabled: !control || Boolean(control.stopRequested),
          onclick: () => { control.pause(); renderJob(); },
        }, t('printer.jobPause')),
        h('button', {
          type: 'button',
          class: 'danger',
          dataset: { tooltipKey: 'actions.job-abort' },
          onclick: () => { control?.abort(); renderJob(); },
        }, t('printer.jobAbort')),
      ]
      : [
        failed.length && h('button', {
          type: 'button',
          dataset: { tooltipKey: 'actions.job-retry-failed' },
          onclick: () => run(failed),
        }, t('printer.jobRetryFailed')),
        pending.length && h('button', {
          type: 'button',
          class: 'primary',
          dataset: { tooltipKey: failed.length ? 'actions.job-resume-next' : 'actions.job-resume' },
          onclick: () => run(pending),
        }, t(failed.length ? 'printer.jobResumeNext' : 'printer.jobResume')),
      ].filter(Boolean);

    jobHost.replaceChildren(...[
      h('p', { class: `state job-${job.status}` }, `${job.id}: ${t(`printer.jobStatus.${job.status}`)} · ${finished}/${job.entries.length}`),
      control?.stopRequested === 'pause' && h('p', { class: 'help' }, t('printer.jobPausing')),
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
            dataset: { tooltipKey: 'actions.job-retry-entry' },
            'aria-label': t('printer.jobRetryAria', { page: entry.pageIndex }),
            title: t('printer.jobRetryTitle'),
            onclick: () => run([entry]),
          }, '↻'),
        ),
        h('div', { class: 'job-entry-meta' },
          h('span', {}, t('printer.jobSent', { sent: entry.sentQuantity, total: entry.item.copies })),
          h('span', {}, t(`printer.entryStatus.${entry.status}`)),
        ),
      ))),
    ].filter(Boolean));
  }

  const stickyHeading = h('h2', {}, t('printer.heading'));
  const stickyHeader = h('div', { class: 'printer-sticky' },
    stickyHeading,
    connectButtons,
    printButtons,
  );

  const connectionDetails = h('div', { class: 'panel-section-plain' },
    autoConnectToggle,
    statusHost,
  );

  const jobSummary = h('summary', {}, t('printer.jobSummary'));
  const jobSection = h('details', { class: 'panel-section', open: true },
    jobSummary,
    jobHost,
  );

  const calibrationSummary = h('summary', {}, t('printer.calibrationSummary'));
  const calibrationSection = h('details', { class: 'panel-section' },
    calibrationSummary,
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

  function applyStaticLabels() {
    stickyHeading.textContent = t('printer.heading');
    copiesLabelText.textContent = `${t('printer.copiesLabel')} `;
    printCurrent.textContent = t('printer.printCurrent');
    printSelected.textContent = t('printer.printSelected');
    testPrint.textContent = t('printer.testPrint');
    testPreviewBtn.textContent = t('printer.testPreviewToggle');
    resetCalBtn.textContent = t('printer.resetCalibration');
    autoConnectLabel.textContent = t('printer.autoConnect');
    tuningHeading.textContent = t('printer.tuningHeading');
    densityLabelEl.textContent = t('printer.densityLabel');
    densityRange.setAttribute('aria-label', t('printer.densityRangeAria'));
    thresholdLabelEl.textContent = t('printer.thresholdLabel');
    thresholdRange.setAttribute('aria-label', t('printer.thresholdRangeAria'));
    jobSummary.textContent = t('printer.jobSummary');
    calibrationSummary.textContent = t('printer.calibrationSummary');
    for (const item of calibrationInputs) {
      item.labelSpan.textContent = t(`printer.calibrationFields.${item.key}`);
    }
    overridesHeading.textContent = t('printer.overridesHeading');
    taskTypeLabelEl.textContent = t('printer.taskTypeLabel');
    if (taskTypeSelect.options[0]) taskTypeSelect.options[0].textContent = t('common.auto');
    printDirLabelEl.textContent = t('printer.printDirectionLabel');
    for (const opt of printDirSelect.options) {
      if (opt.value === '') opt.textContent = t('common.auto');
      else if (opt.value === 'top') opt.textContent = t('printer.dirTop');
      else if (opt.value === 'left') opt.textContent = t('printer.dirLeft');
    }
    printheadLabelEl.textContent = t('printer.printheadPxLabel');
    diagnosticsSummary.textContent = t('printer.diagnosticsHeading');
    diagnosticsHelp.textContent = t('printer.diagnosticsHelp');
    diagnosticsButton.textContent = t('printer.diagnosticsButton');
    diagnosticsOutput.setAttribute('aria-label', t('printer.diagnosticsAria'));
    if (!diagnosticsHasRun) diagnosticsOutput.value = t('printer.diagnosticsEmpty');
  }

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
    refreshLocale() {
      statusSignature = null;
      applyStaticLabels();
      renderStatus();
      renderPrintTuning();
      renderCalibration();
      renderLayout();
      renderJob();
    },
  };
}
