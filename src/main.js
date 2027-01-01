/** App initialisation and wiring of header, 4-tab sidebar, editor, batch and printer panels. */
import { createStore } from './state.js';
import { createElement, createDefaultTemplate, parseTemplateJson, validateTemplate, PRESETS } from './model/schema.js';
import { BUILT_IN_TEMPLATES, builtInTemplate } from './data/templates.js';
import { roundMm } from './model/units.js';
import { NiimbotAdapter } from './printer/niimbotAdapter.js';
import { createEditorCanvas } from './ui/editorCanvas.js';
import { createInspector } from './ui/inspector.js';
import { createBatchPanel } from './ui/batchPanel.js';
import { createPrinterPanel } from './ui/printerPanel.js';
import { h, toast, downloadBlob, isTextInput } from './ui/dom.js';
import { initHelp } from './ui/help.js';
import { initTooltips } from './ui/tooltips.js';
import { initPwa } from './ui/pwa.js';

const $ = (selector) => document.querySelector(selector);

const store = createStore();
const adapter = new NiimbotAdapter();
let view = 'edit';

const printerPill = $('#printer-pill');
const printerPillText = $('#printer-pill-text');
const headerPrintBtn = $('#header-print');

function updateHeaderPrinter({ state, text, canPrint, printing }) {
  printerPill.classList.toggle('is-connected', state === 'connected');
  printerPill.classList.toggle('is-connecting', state === 'connecting');
  printerPillText.textContent = text;
  headerPrintBtn.disabled = !canPrint || printing;
}

const printer = createPrinterPanel({
  host: $('#panel-printer'),
  overridesMount: $('#printer-overrides-host'),
  diagnosticsMount: $('#diagnostics-host'),
  store,
  adapter,
  getBatchItems: () => batch.selectedItems(),
  onProfileChange: () => editor?.render(),
  onStatusChange: updateHeaderPrinter,
});

const editor = createEditorCanvas({
  host: $('#stage'),
  store,
  getPrintProfile: () => printer.getPrintProfile(),
  onEditValue: () => {
    showSidebar('element');
    inspector.focusValue();
  },
  onStatus: (info, warnings) => {
    $('#status-info').textContent = info;
    const warnEl = $('#status-warnings');
    warnEl.textContent = warnings.length ? `⚠ ${warnings.join(' · ')}` : '';
    warnEl.title = warnings.length ? 'Klicken, um die Drucksimulation zu öffnen' : '';
  },
});

const inspector = createInspector({
  elementHost: $('#panel-element'),
  labelHost: $('#panel-label'),
  layoutHost: printer.layoutHost,
  store,
  commands: editor.commands,
});

const batch = createBatchPanel({
  host: $('#batch'),
  store,
  onOpenRecord: (index) => {
    store.setActiveRecord(index);
    showView('edit');
  },
  onPrint: (items) => {
    showSidebar('printer');
    printer.printItems(items);
  },
});

// ---- views & tabs (instant switch avoids dual flex:1 height jump) ------------

function showView(next) {
  view = next;
  document.querySelectorAll('[data-view]').forEach((b) => {
    const active = b.dataset.view === next;
    b.setAttribute('aria-selected', String(active));
    b.tabIndex = active ? 0 : -1;
  });
  $('#canvas-toolbar').hidden = next !== 'edit';
  $('#batch').hidden = next !== 'batch';
  $('#stage').hidden = next === 'batch';
  $('#statusbar').hidden = next === 'batch';
  editor.setView(next);
  batch.setVisible(next === 'batch');
}

function showSidebar(panel) {
  document.querySelectorAll('[data-panel]').forEach((b) => {
    const active = b.dataset.panel === panel;
    b.setAttribute('aria-selected', String(active));
    b.tabIndex = active ? 0 : -1;
  });
  for (const name of ['element', 'label', 'printer', 'settings']) {
    const element = $(`#panel-${name}`);
    const isTarget = name === panel;
    element.hidden = !isTarget;
    element.classList.toggle('is-visible', isTarget);
    if (isTarget) element.removeAttribute('aria-hidden');
    else element.setAttribute('aria-hidden', 'true');
  }
}

document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => showView(b.dataset.view)));
document.querySelectorAll('[data-panel]').forEach((b) => b.addEventListener('click', () => showSidebar(b.dataset.panel)));

// WAI-ARIA Left/Right arrow navigation for tablists.
document.querySelectorAll('[role="tablist"]').forEach((tablist) => {
  tablist.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const current = tabs.indexOf(document.activeElement);
    if (current < 0) return;
    event.preventDefault();
    const next = (current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next].focus();
    tabs[next].click();
  });
});

// Clicking statusbar warnings jumps straight to print simulation.
$('#status-warnings').addEventListener('click', () => {
  if ($('#status-warnings').textContent) showView('sim');
});
$('#status-warnings').addEventListener('keydown', (event) => {
  if ((event.key === 'Enter' || event.key === ' ') && $('#status-warnings').textContent) {
    event.preventDefault();
    showView('sim');
  }
});

// ---- template files ------------------------------------------------------------

function showError(title, message) {
  $('#dialog-title').textContent = title;
  $('#dialog-message').textContent = message;
  $('#dialog').showModal();
}

function importTemplate(text, name) {
  try {
    store.replaceTemplate(parseTemplateJson(text));
    toast(`Vorlage ${name} importiert`);
  } catch (e) {
    showError(`Import von ${name} abgelehnt`, e.message);
  }
}

function exportTemplate() {
  const { template } = store.state;
  const { widthMm, heightMm } = template.label;
  downloadBlob(
    new Blob([`${JSON.stringify(template, null, 2)}\n`], { type: 'application/json' }),
    `etikett-${widthMm}x${heightMm}.json`,
  );
}

async function openFile(file) {
  const text = await file.text();
  const trimmed = text.replace(/^\uFEFF/, '').trimStart();
  const isJson = /\.json$/i.test(file.name);
  if (isJson && !trimmed.startsWith('[')) {
    importTemplate(text, file.name);
  } else if (isJson || /\.(csv|tsv|txt)$/i.test(file.name)) {
    showView('batch');
    batch.importText(text, file.name);
  } else {
    toast(`Dateityp nicht unterstützt: ${file.name}`, 'error');
  }
}

// Only file drops are intercepted; dragging text into inputs keeps working.
const hasFiles = (event) => [...(event.dataTransfer?.types ?? [])].includes('Files');
window.addEventListener('dragover', (event) => {
  if (hasFiles(event)) event.preventDefault();
});
window.addEventListener('drop', (event) => {
  if (!hasFiles(event)) return;
  event.preventDefault();
  const [file] = event.dataTransfer.files;
  if (file) openFile(file);
});

// ---- header Neu / Vorlagen menu ----------------------------------------------

const newMenu = $('#new-menu');
const newMenuList = $('#new-menu-list');
const undoToastAction = () => ({ label: 'Rückgängig', onClick: () => store.undo() });

function closeNewMenu() {
  newMenu.open = false;
}

newMenuList.append(
  h('div', { class: 'menu-heading' }, 'Leere Vorlage (Format)'),
  ...PRESETS.map((preset) => h('button', {
    type: 'button',
    class: 'menu-item',
    role: 'menuitem',
    onclick: () => {
      closeNewMenu();
      store.setSettings({ preset: preset.id });
      store.replaceTemplate(createDefaultTemplate(preset.id));
      showView('edit');
      showSidebar('label');
      toast(`Neue Vorlage (${preset.name}) angelegt`, 'info', undoToastAction());
    },
  }, `Neu: ${preset.name}`)),
  h('div', { class: 'menu-sep' }),
  h('div', { class: 'menu-heading' }, 'Vorlagen – 50 × 30 mm'),
  ...BUILT_IN_TEMPLATES.filter((entry) => entry.format === 'single').map((entry) => h('button', {
    type: 'button',
    class: 'menu-item',
    role: 'menuitem',
    onclick: () => loadBuiltIn(entry),
  }, entry.name)),
  h('div', { class: 'menu-sep' }),
  h('div', { class: 'menu-heading' }, 'Vorlagen – 2 × 25 × 30 mm'),
  ...BUILT_IN_TEMPLATES.filter((entry) => entry.format === 'double').map((entry) => h('button', {
    type: 'button',
    class: 'menu-item',
    role: 'menuitem',
    onclick: () => loadBuiltIn(entry),
  }, entry.name)),
);

function loadBuiltIn(entry) {
  closeNewMenu();
  try {
    store.replaceTemplate(validateTemplate(builtInTemplate(entry)));
    showView('edit');
    showSidebar('label');
    toast(`Vorlage „${entry.name}“ geladen`, 'info', undoToastAction());
  } catch (e) {
    showError(`Vorlage „${entry.name}“ ist ungültig`, e.message);
  }
}

document.addEventListener('click', (event) => {
  if (newMenu.open && !newMenu.contains(event.target)) closeNewMenu();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && newMenu.open) closeNewMenu();
});

// ---- toolbar actions ---------------------------------------------------------

function updateLabelBadge() {
  const { widthMm, heightMm, dpi } = store.state.template.label;
  const mode = store.state.template.layout?.mode === 'multiple'
    ? ` · ${store.state.template.layout.rows}×${store.state.template.layout.columns}`
    : '';
  $('#label-summary-badge').textContent = `${widthMm}×${heightMm} mm · ${dpi} dpi${mode}`;
}

function addElement(type) {
  const { template } = store.state;
  const element = createElement(type, template.label, new Set(template.elements.map((e) => e.id)));
  if (element.type !== 'line') {
    element.x = roundMm(Math.max(0, Math.round((template.label.widthMm - element.w)) / 2));
    element.y = roundMm(Math.max(0, Math.round((template.label.heightMm - element.h)) / 2));
  }
  store.update((t) => { t.elements.push(element); });
  showView('edit');
  showSidebar('element');
  store.select([element.id]);
}

const fileInput = $('#template-file');
fileInput.addEventListener('change', async () => {
  const [file] = fileInput.files;
  fileInput.value = '';
  if (file) importTemplate(await file.text(), file.name);
});

const actions = {
  import: () => fileInput.click(),
  export: exportTemplate,
  'open-printer': () => showSidebar('printer'),
  'quick-print': () => {
    showSidebar('printer');
    printer.printCurrent();
  },
  undo: () => store.undo(),
  redo: () => store.redo(),
  'zoom-in': () => editor.zoomBy(1.25),
  'zoom-out': () => editor.zoomBy(0.8),
  'zoom-fit': () => editor.zoomFit(),
  'record-prev': () => store.setActiveRecord(store.state.activeRecord - 1),
  'record-next': () => store.setActiveRecord(store.state.activeRecord + 1),
};
document.querySelectorAll('[data-action]').forEach((b) => b.addEventListener('click', () => actions[b.dataset.action]?.()));
document.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => addElement(b.dataset.add)));

const gridSelect = $('#grid');
gridSelect.value = String(store.state.settings.gridMm);
gridSelect.addEventListener('change', () => store.setSettings({ gridMm: Number(gridSelect.value) }));
const guidesBox = $('#guides');
guidesBox.checked = store.state.settings.smartGuides;
guidesBox.addEventListener('change', () => store.setSettings({ smartGuides: guidesBox.checked }));

const tooltipsEnabled = $('#tooltips-enabled');
const tooltipDelayRange = $('#tooltip-delay-range');
const tooltipDelayInput = $('#tooltip-delay');
const tooltipDelayError = $('#tooltip-delay-error');

function renderTooltipSettings() {
  const { tooltipsEnabled: enabled, tooltipDelayMs } = store.state.settings;
  tooltipsEnabled.checked = enabled;
  tooltipDelayRange.value = String(tooltipDelayMs);
  tooltipDelayRange.disabled = !enabled;
  tooltipDelayInput.value = String(tooltipDelayMs);
  tooltipDelayInput.disabled = !enabled;
  tooltipDelayError.textContent = '';
  tooltipDelayInput.classList.remove('invalid');
}

tooltipsEnabled.addEventListener('change', () => {
  store.setSettings({ tooltipsEnabled: tooltipsEnabled.checked });
  renderTooltipSettings();
});
tooltipDelayRange.addEventListener('input', () => {
  const value = Number(tooltipDelayRange.value);
  tooltipDelayInput.value = String(value);
  tooltipDelayInput.classList.remove('invalid');
  tooltipDelayError.textContent = '';
  store.setSettings({ tooltipDelayMs: value });
});
tooltipDelayInput.addEventListener('input', () => {
  const raw = tooltipDelayInput.value.trim();
  const value = Number(raw);
  const valid = raw !== '' && Number.isInteger(value) && value >= 0 && value <= 2000;
  tooltipDelayInput.classList.toggle('invalid', !valid);
  tooltipDelayError.textContent = valid ? '' : 'Bitte einen ganzzahligen Wert von 0 bis 2000 ms eingeben.';
  if (!valid) return;
  tooltipDelayRange.value = String(value);
  store.setSettings({ tooltipDelayMs: value });
});
tooltipDelayInput.addEventListener('blur', () => {
  if (tooltipDelayInput.classList.contains('invalid')) {
    tooltipDelayInput.value = String(store.state.settings.tooltipDelayMs);
    tooltipDelayRange.value = String(store.state.settings.tooltipDelayMs);
    tooltipDelayInput.classList.remove('invalid');
  }
  tooltipDelayError.textContent = '';
});
renderTooltipSettings();

function updateToolbar() {
  $('[data-action="undo"]').disabled = !store.canUndo();
  $('[data-action="redo"]').disabled = !store.canRedo();
}

function updateRecordNav() {
  const { records, activeRecord } = store.state;
  $('#record-nav').hidden = records.length === 0;
  $('#record-label').textContent = `Datensatz ${activeRecord + 1} / ${records.length}`;
}

window.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]')) return;
  const mod = event.metaKey || event.ctrlKey;
  if (!mod) return;
  const key = event.key.toLowerCase();
  if (key === 's') {
    event.preventDefault();
    exportTemplate();
  } else if (!isTextInput(event.target) && (key === 'z' || key === 'y')) {
    event.preventDefault();
    if (key === 'y' || event.shiftKey) store.redo();
    else store.undo();
  }
});

// ---- state changes ------------------------------------------------------------

let warnedStorage = false;
store.subscribe((reason) => {
  if (reason === 'settings') renderTooltipSettings();
  if (reason !== 'recordOptions') editor.render();
  if (reason === 'preview' || reason === 'template' || reason === 'selection') inspector.render();
  if (reason === 'template') {
    printer.refresh();
    updateLabelBadge();
  }
  if (reason === 'template' || reason === 'records') batch.invalidate();
  if (reason === 'records' || reason === 'activeRecord') updateRecordNav();
  updateToolbar();
  if (store.storageWarning && !warnedStorage) {
    warnedStorage = true;
    toast('LocalStorage ist voll oder gesperrt – Änderungen bitte als JSON exportieren', 'error');
  }
});

showSidebar('label');
inspector.render();
updateLabelBadge();
updateToolbar();
updateRecordNav();
showView(view);

if (store.state.loadError) showError('Gespeicherte Vorlage war ungültig', store.state.loadError);
if (!globalThis.qrcode) toast('vendor/qrcode.js konnte nicht geladen werden', 'error');
if (!globalThis.niimbluelib) toast('vendor/niimbluelib.min.js konnte nicht geladen werden', 'error');
initHelp();
initTooltips(store);
initPwa({ toast });
document.body.dataset.ready = 'true';
