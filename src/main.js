/** App initialisation and wiring of state, editor, inspector, batch and printer panels. */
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

const printer = createPrinterPanel({
  host: $('#panel-printer'),
  store,
  adapter,
  getBatchItems: () => batch.selectedItems(),
  onProfileChange: () => editor?.render(),
});

const editor = createEditorCanvas({
  host: $('#stage'),
  store,
  getPrintProfile: () => printer.getPrintProfile(),
  onEditValue: () => {
    showSidebar('inspector');
    inspector.focusValue();
  },
  onStatus: (info, warnings) => {
    $('#status-info').textContent = info;
    $('#status-warnings').textContent = warnings.length ? `⚠ ${warnings.join(' · ')}` : '';
  },
});

const inspector = createInspector({ host: $('#panel-inspector'), store, commands: editor.commands });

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

// ---- views -------------------------------------------------------------------

function showView(next) {
  view = next;
  document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.view === next)));
  $('#batch').hidden = next !== 'batch';
  $('#stage').hidden = next === 'batch';
  $('#statusbar').hidden = next === 'batch';
  editor.setView(next);
  batch.setVisible(next === 'batch');
}

function showSidebar(panel) {
  document.querySelectorAll('[data-panel]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.panel === panel)));
  for (const name of ['inspector', 'printer', 'settings']) {
    const element = $(`#panel-${name}`);
    if (name === panel) {
      if (element.hidden) {
        element.hidden = false;
        element.inert = false;
        element.removeAttribute('aria-hidden');
        requestAnimationFrame(() => element.classList.add('is-visible'));
      }
    } else if (!element.hidden) {
      element.inert = true;
      element.setAttribute('aria-hidden', 'true');
      element.classList.remove('is-visible');
      setTimeout(() => { if (element.getAttribute('aria-hidden') === 'true') element.hidden = true; }, 150);
    }
  }
}

document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => showView(b.dataset.view)));
document.querySelectorAll('[data-panel]').forEach((b) => b.addEventListener('click', () => showSidebar(b.dataset.panel)));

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

// ---- toolbar -----------------------------------------------------------------

const presetSelect = $('#preset');
presetSelect.append(...PRESETS.map((p) => h('option', { value: p.id }, p.name)));
presetSelect.value = store.state.settings.preset;
presetSelect.addEventListener('change', () => store.setSettings({ preset: presetSelect.value }));

const templateSelect = $('#built-in-template');
for (const [format, label] of [['single', '50 × 30 mm'], ['double', '2 × 25 × 30 mm']]) {
  templateSelect.append(h('optgroup', { label },
    BUILT_IN_TEMPLATES.filter((entry) => entry.format === format)
      .map((entry) => h('option', { value: entry.id }, entry.name))));
}
templateSelect.addEventListener('change', () => {
  const id = templateSelect.value;
  if (!id) return;
  const entry = BUILT_IN_TEMPLATES.find((item) => item.id === id);
  if (!entry) {
    showError('Vorlage nicht gefunden', 'Bitte wähle eine vorhandene Vorlage aus.');
    return;
  }
  try {
    store.replaceTemplate(validateTemplate(builtInTemplate(entry)));
    showView('edit');
    showSidebar('inspector');
    toast(`Vorlage „${entry.name}“ geladen (Rückgängig mit Strg/Cmd+Z)`);
  } catch (e) {
    showError(`Vorlage „${entry.name}“ ist ungültig`, e.message);
  }
});

function addElement(type) {
  const { template } = store.state;
  const element = createElement(type, template.label, new Set(template.elements.map((e) => e.id)));
  if (element.type !== 'line') {
    element.x = roundMm(Math.max(0, Math.round((template.label.widthMm - element.w)) / 2));
    element.y = roundMm(Math.max(0, Math.round((template.label.heightMm - element.h)) / 2));
  }
  store.update((t) => { t.elements.push(element); });
  showView('edit');
  showSidebar('inspector');
  store.select([element.id]);
}

const fileInput = $('#template-file');
fileInput.addEventListener('change', async () => {
  const [file] = fileInput.files;
  fileInput.value = '';
  if (file) importTemplate(await file.text(), file.name);
});

const actions = {
  new: () => {
    store.replaceTemplate(createDefaultTemplate(presetSelect.value));
    toast('Neue Vorlage angelegt (Rückgängig mit Strg/Cmd+Z)');
  },
  import: () => fileInput.click(),
  export: exportTemplate,
  undo: () => store.undo(),
  redo: () => store.redo(),
  duplicate: () => editor.commands.duplicate(),
  delete: () => editor.commands.remove(),
  group: () => editor.commands.group(),
  ungroup: () => editor.commands.ungroup(),
  'zoom-in': () => editor.zoomBy(1.25),
  'zoom-out': () => editor.zoomBy(0.8),
  'zoom-fit': () => editor.zoomFit(),
  'record-prev': () => store.setActiveRecord(store.state.activeRecord - 1),
  'record-next': () => store.setActiveRecord(store.state.activeRecord + 1),
};
document.querySelectorAll('[data-action]').forEach((b) => b.addEventListener('click', () => actions[b.dataset.action]()));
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
  const count = store.state.selectedIds.length;
  $('[data-action="undo"]').disabled = !store.canUndo();
  $('[data-action="redo"]').disabled = !store.canRedo();
  $('[data-action="duplicate"]').disabled = !count;
  $('[data-action="delete"]').disabled = !count;
  $('[data-action="group"]').disabled = count < 2;
  $('[data-action="ungroup"]').disabled = !store.state.template.elements.some(
    (e) => e.groupId && store.state.selectedIds.includes(e.id),
  );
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
  if (reason === 'template') printer.refresh();
  if (reason === 'template' || reason === 'records') batch.invalidate();
  if (reason === 'records' || reason === 'activeRecord') updateRecordNav();
  updateToolbar();
  if (store.storageWarning && !warnedStorage) {
    warnedStorage = true;
    toast('LocalStorage ist voll oder gesperrt – Änderungen bitte als JSON exportieren', 'error');
  }
});

showSidebar('inspector');
inspector.render();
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
