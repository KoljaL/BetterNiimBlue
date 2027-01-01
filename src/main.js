/** App initialisation and wiring of header, 4-tab sidebar, editor, batch and printer panels. */
import { createStore, SETTINGS_KEY } from './state.js';
import { createElement, createDefaultTemplate, parseTemplateJson, validateTemplate, PRESETS } from './model/schema.js';
import { BUILT_IN_TEMPLATES, builtInTemplate, getTemplateName } from './data/templates.js';
import { roundMm } from './model/units.js';
import { getLocale, onLocaleChange, resolveLocale, setLocale, t } from './i18n/index.js';
import { NiimbotAdapter } from './printer/niimbotAdapter.js';
import { createEditorCanvas } from './ui/editorCanvas.js';
import { createInspector } from './ui/inspector.js';
import { createBatchPanel } from './ui/batchPanel.js';
import { createPrinterPanel } from './ui/printerPanel.js';
import { syncToolbarView } from './ui/toolbar.js';
import { h, toast, downloadBlob, isTextInput } from './ui/dom.js';
import { initHelp } from './ui/help.js';
import { initTooltips } from './ui/tooltips.js';
import { initPwa } from './ui/pwa.js';
import { createSymbolPicker } from './ui/symbolPicker.js';
import { createTemplateGallery } from './ui/templateGallery.js';
import { isSvgFile, sanitizeSvg, MAX_SVG_BYTES } from './render/svgImport.js';

const $ = (selector) => document.querySelector(selector);

const store = createStore();
// Resolve initial locale without overwriting settings.language when null (system/browser mode).
setLocale(resolveLocale(store.state.settings.language));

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

const zoomLevelBtn = $('#zoom-level');
const splitToggleBtn = $('#split-toggle');
const sidebarResizer = $('#sidebar-resizer');
const sidebarCollapseBtn = $('#sidebar-collapse');
const sidebarExpandBtn = $('#sidebar-expand');
const mobileMoreMenu = $('#mobile-more-menu');
const pwaInstallBtn = $('#pwa-install');
const moreInstallBtn = $('#more-install');
const languageSelect = $('#language-setting');

const isMobile = () => window.matchMedia('(max-width: 900px)').matches;
let splitView = false;
let currentSidebar = 'label';

const SIDEBAR_WIDTH_KEY = 'bnb.sidebarWidth';
const SIDEBAR_COLLAPSED_KEY = 'bnb.sidebarCollapsed';
const SIDEBAR_MIN = 280;
const SIDEBAR_MAX = 560;

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota/privacy mode failures for UI layout preferences.
  }
}

function updateZoomReadout({ scale, isFit }) {
  if (!zoomLevelBtn) return;
  const pct = Math.round(scale * 100);
  zoomLevelBtn.textContent = isFit ? t('statusbar.zoomFitLabel', { pct }) : t('statusbar.zoomPct', { pct });
}

function setMobileView(target) {
  document.body.dataset.mobileView = target;
  document.querySelectorAll('#mobile-nav button[data-mobile]').forEach((btn) => {
    if (btn.dataset.mobile === target) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });
}

function closeMobileMoreMenu() {
  if (mobileMoreMenu) mobileMoreMenu.open = false;
}

function applySidebarWidth(widthPx, persist = true) {
  const clamped = Math.round(Math.max(SIDEBAR_MIN, Math.min(SIDEBAR_MAX, widthPx)));
  document.documentElement.style.setProperty('--sidebar-width', `${clamped}px`);
  if (persist) writeStorage(SIDEBAR_WIDTH_KEY, String(clamped));
  return clamped;
}

function resetSidebarWidth() {
  document.documentElement.style.removeProperty('--sidebar-width');
  writeStorage(SIDEBAR_WIDTH_KEY, null);
  editor?.render();
}

function applySidebarCollapsed(collapsed, persist = true) {
  document.body.classList.toggle('sidebar-collapsed', collapsed);
  if (sidebarExpandBtn) sidebarExpandBtn.hidden = !collapsed;
  if (persist) writeStorage(SIDEBAR_COLLAPSED_KEY, collapsed ? '1' : '0');
  editor?.render();
}

function setSplitView(enabled) {
  splitView = Boolean(enabled);
  if (splitToggleBtn) splitToggleBtn.setAttribute('aria-pressed', String(splitView));
  syncToolbarView($('#canvas-toolbar'), view, splitView);
  if (splitView && view === 'batch') showView('edit');
  editor?.setSplitView(splitView);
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

let statusWarningIds = [];
const editor = createEditorCanvas({
  host: $('#stage'),
  store,
  getPrintProfile: () => printer.getPrintProfile(),
  onEditValue: () => {
    showSidebar('element', { focusMobile: true });
    inspector.focusValue();
  },
  onStatus: (info, warnings, elementIds) => {
    $('#status-info').textContent = info;
    const warnEl = $('#status-warnings');
    warnEl.textContent = warnings.length ? `⚠ ${warnings.join(' · ')}` : '';
    statusWarningIds = elementIds;
    warnEl.title = warnings.length ? t('statusbar.warningsTitle') : '';
  },
  onZoomChange: updateZoomReadout,
  simulationToolbarHost: $('#toolbar-sim'),
});

const svgFileInput = $('#svg-file');

function fitSvgBox(viewBox, label, { maxRatio = 0.7, maxMm = Infinity } = {}) {
  const m = label.marginsMm ?? { top: 0, right: 0, bottom: 0, left: 0 };
  const availW = Math.max(4, label.widthMm - m.left - m.right);
  const availH = Math.max(4, label.heightMm - m.top - m.bottom);
  const maxW = Math.min(availW * maxRatio, maxMm);
  const maxH = Math.min(availH * maxRatio, maxMm);
  const aspect = viewBox.width / viewBox.height;
  let w = maxW;
  let h = w / aspect;
  if (h > maxH) {
    h = maxH;
    w = h * aspect;
  }
  return {
    w: roundMm(Math.max(1, w)),
    h: roundMm(Math.max(1, h)),
  };
}

function insertSvgElement(svgData, viewBox, name, invert = false, fitOptions = {}) {
  const { template } = store.state;
  const element = createElement('svg', template.label, new Set(template.elements.map((e) => e.id)));
  const size = fitSvgBox(viewBox, template.label, fitOptions);
  element.w = size.w;
  element.h = size.h;
  element.x = roundMm(Math.max(0, (template.label.widthMm - element.w) / 2));
  element.y = roundMm(Math.max(0, (template.label.heightMm - element.h) / 2));
  element.svgData = svgData;
  element.mode = 'threshold';
  element.threshold = 128;
  element.invert = Boolean(invert);
  if (name) element.name = name.slice(0, 80);
  store.update((tpl) => { tpl.elements.push(element); });
  showView('edit');
  store.select([element.id]);
  if (isMobile()) {
    setMobileView('canvas');
    toast(t('toasts.graphicAddedMobile'));
  } else {
    showSidebar('element');
  }
}

async function importSvgFile(file) {
  if (!isSvgFile(file)) {
    const isRaster = /\.(png|jpe?g|gif|webp|bmp|tiff?)$/i.test(file?.name ?? '')
      || (String(file?.type ?? '').toLowerCase().startsWith('image/') && file.type !== 'image/svg+xml');
    if (isRaster) {
      showError(t('dialog.errorUnsupportedTypeTitle'), t('dialog.errorRasterUnsupported'));
    } else {
      showError(t('dialog.errorUnsupportedTypeTitle'), t('dialog.errorInvalidSvgFile', { name: file?.name ?? t('common.file') }));
    }
    return;
  }
  if (file.size > MAX_SVG_BYTES) {
    showError(t('dialog.errorSvgRejectedTitle'), t('dialog.errorSvgTooLarge'));
    return;
  }
  try {
    const text = await file.text();
    const { svgData, viewBox } = sanitizeSvg(text);
    const fallbackName = t('inspector.types.svg');
    const baseName = String(file.name || fallbackName).replace(/\.svg$/i, '').trim() || fallbackName;
    insertSvgElement(svgData, viewBox, baseName, false, { maxRatio: 0.7 });
    toast(t('toasts.svgImported', { name: baseName }), 'info', undoToastAction());
  } catch (e) {
    showError(t('dialog.errorSvgRejectedTitle'), e.message);
  }
}

const symbolPicker = createSymbolPicker({
  onSelect: (symbol) => {
    try {
      const { svgData, viewBox } = sanitizeSvg(symbol.svgData);
      insertSvgElement(svgData, viewBox, symbol.name, Boolean(symbol.invert), { maxRatio: 0.6, maxMm: 10 });
      toast(t('toasts.symbolInserted', { name: symbol.name }), 'info', undoToastAction());
    } catch (e) {
      showError(t('dialog.errorSymbolInsertTitle'), e.message);
    }
  },
});

const templateGallery = createTemplateGallery({
  store,
  onLoad: (tpl, name) => {
    store.replaceTemplate(tpl);
    showView('edit');
    showSidebar('label');
    toast(t('toasts.templateLoaded', { name }), 'info', undoToastAction());
  },
});

const inspector = createInspector({
  elementHost: $('#panel-element'),
  labelHost: $('#panel-label'),
  layoutHost: printer.layoutHost,
  store,
  commands: {
    ...editor.commands,
    openSymbols: () => symbolPicker.open(),
    importSvg: () => svgFileInput?.click(),
  },
});

const batch = createBatchPanel({
  host: $('#batch'),
  toolbarHost: $('#toolbar-batch-tools'),
  store,
  onOpenRecord: (index, warningIds = []) => {
    store.setActiveRecord(index);
    showView('edit');
    setMobileView('canvas');
    if (warningIds.length) editor.focusElements(warningIds);
  },
  onPrint: (items) => {
    showSidebar('printer', { focusMobile: true });
    printer.printItems(items);
  },
});

// ---- views & tabs (instant switch avoids dual flex:1 height jump) ------------

function showView(next) {
  view = next;
  document.body.classList.toggle('in-batch', next === 'batch');
  document.querySelectorAll('[data-view]').forEach((b) => {
    const active = b.dataset.view === next;
    b.setAttribute('aria-selected', String(active));
    b.tabIndex = active ? 0 : -1;
  });
  syncToolbarView($('#canvas-toolbar'), next, splitView);
  $('#batch').hidden = next !== 'batch';
  $('#stage').hidden = next === 'batch';
  $('#statusbar').hidden = next === 'batch';
  if (next === 'batch') setMobileView('batch');
  else if (document.body.dataset.mobileView === 'batch') setMobileView('canvas');
  editor.setView(next);
  batch.setVisible(next === 'batch');
}

function showSidebar(panel, { focusMobile = false } = {}) {
  currentSidebar = panel;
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
  if (focusMobile) setMobileView(panel);
}

document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
  if (splitView && b.dataset.view !== 'batch') setSplitView(false);
  showView(b.dataset.view);
  if (b.dataset.view !== 'batch') setMobileView('canvas');
}));
document.querySelectorAll('[data-panel]').forEach((b) => b.addEventListener('click', () => showSidebar(b.dataset.panel, { focusMobile: true })));
document.querySelectorAll('#mobile-nav button[data-mobile]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.mobile;
    if (target === 'canvas') {
      if (view === 'batch') showView('edit');
      setMobileView('canvas');
    } else if (target === 'batch') {
      showView('batch');
      setMobileView('batch');
    } else {
      showSidebar(target, { focusMobile: true });
    }
  });
});

if (splitToggleBtn) {
  splitToggleBtn.addEventListener('click', () => setSplitView(!splitView));
}
window.matchMedia('(min-width: 1440px)').addEventListener('change', () => editor.render());

if (sidebarCollapseBtn) {
  sidebarCollapseBtn.addEventListener('click', () => applySidebarCollapsed(true));
}
if (sidebarExpandBtn) {
  sidebarExpandBtn.addEventListener('click', () => applySidebarCollapsed(false));
}
if (sidebarResizer) {
  let resizing = false;
  const finishResize = () => {
    if (!resizing) return;
    resizing = false;
    document.body.classList.remove('is-resizing-sidebar');
    editor.render();
  };
  sidebarResizer.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || isMobile()) return;
    event.preventDefault();
    resizing = true;
    document.body.classList.add('is-resizing-sidebar');
    sidebarResizer.setPointerCapture(event.pointerId);
  });
  sidebarResizer.addEventListener('pointermove', (event) => {
    if (!resizing) return;
    applySidebarWidth(window.innerWidth - event.clientX);
  });
  sidebarResizer.addEventListener('pointerup', finishResize);
  sidebarResizer.addEventListener('pointercancel', finishResize);
  sidebarResizer.addEventListener('dblclick', resetSidebarWidth);
  sidebarResizer.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const sidebarRect = $('#sidebar')?.getBoundingClientRect();
    const currentWidth = sidebarRect?.width || 360;
    const delta = event.key === 'ArrowLeft' ? 16 : -16;
    applySidebarWidth(currentWidth + delta);
    editor.render();
  });
}

const syncMoreInstall = () => {
  if (moreInstallBtn && pwaInstallBtn) moreInstallBtn.hidden = pwaInstallBtn.hidden;
};
syncMoreInstall();
if (pwaInstallBtn && moreInstallBtn) {
  new MutationObserver(syncMoreInstall).observe(pwaInstallBtn, { attributes: true, attributeFilter: ['hidden'] });
}

const savedWidth = Number(readStorage(SIDEBAR_WIDTH_KEY));
if (Number.isFinite(savedWidth) && savedWidth >= SIDEBAR_MIN && savedWidth <= SIDEBAR_MAX) {
  applySidebarWidth(savedWidth, false);
}
if (readStorage(SIDEBAR_COLLAPSED_KEY) === '1') {
  applySidebarCollapsed(true, false);
}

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

// Warnings jump to the affected elements; Alt-click keeps the direct simulation route.
$('#status-warnings').addEventListener('click', (event) => {
  if (!$('#status-warnings').textContent) return;
  if (event.altKey) {
    showView('sim');
    return;
  }
  showView('edit');
  setMobileView('canvas');
  editor.focusElements(statusWarningIds);
});
$('#status-warnings').addEventListener('keydown', (event) => {
  if ((event.key === 'Enter' || event.key === ' ') && $('#status-warnings').textContent) {
    event.preventDefault();
    showView('edit');
    setMobileView('canvas');
    editor.focusElements(statusWarningIds);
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
    toast(t('toasts.templateImported', { name }));
  } catch (e) {
    showError(t('dialog.errorImportRejectedTitle', { name }), e.message);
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
  if (isSvgFile(file) || /\.(png|jpe?g|gif|webp|bmp|tiff?)$/i.test(file.name)) {
    await importSvgFile(file);
    return;
  }
  const text = await file.text();
  const trimmed = text.replace(/^\uFEFF/, '').trimStart();
  const isJson = /\.json$/i.test(file.name);
  if (isJson && !trimmed.startsWith('[')) {
    importTemplate(text, file.name);
  } else if (isJson || /\.(csv|tsv|txt)$/i.test(file.name)) {
    showView('batch');
    batch.importText(text, file.name);
  } else {
    toast(t('dialog.errorUnsupportedFileType', { name: file.name }), 'error');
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

// ---- header New / Templates menu ----------------------------------------------

const newMenu = $('#new-menu');
const newMenuList = $('#new-menu-list');
const undoToastAction = () => ({ label: t('common.undo'), onClick: () => store.undo() });

function closeNewMenu() {
  newMenu.open = false;
}

function renderNewMenu() {
  const locale = getLocale();
  newMenuList.replaceChildren(
    h('button', {
      type: 'button',
      class: 'menu-item',
      role: 'menuitem',
      dataset: { tooltipKey: 'actions.open-gallery' },
      onclick: () => {
        closeNewMenu();
        templateGallery.open();
      },
    }, t('header.menuGallery', {}, locale)),
    h('div', { class: 'menu-sep' }),
    h('div', { class: 'menu-heading' }, t('header.menuBlankHeading', {}, locale)),
    ...PRESETS.map((preset) => h('button', {
      type: 'button',
      class: 'menu-item',
      role: 'menuitem',
      dataset: { tooltipKey: 'dynamic.menuNewPreset', presetSize: preset.name, tooltipParam: preset.name },
      onclick: () => {
        closeNewMenu();
        store.setSettings({ preset: preset.id });
        store.replaceTemplate(createDefaultTemplate(preset.id));
        showView('edit');
        showSidebar('label');
        toast(t('toasts.newTemplateCreated', { name: preset.name }), 'info', undoToastAction());
      },
    }, t('header.menuNewPreset', { name: preset.name }, locale))),
    h('div', { class: 'menu-sep' }),
    h('div', { class: 'menu-heading' }, t('header.menuSingleHeading', {}, locale)),
    ...BUILT_IN_TEMPLATES.filter((entry) => entry.format === 'single').map((entry) => h('button', {
      type: 'button',
      class: 'menu-item',
      role: 'menuitem',
      dataset: { tooltipKey: 'dynamic.menuBuiltIn', templateId: entry.id },
      onclick: () => loadBuiltIn(entry),
    }, getTemplateName(entry, locale))),
    h('div', { class: 'menu-sep' }),
    h('div', { class: 'menu-heading' }, t('header.menuDoubleHeading', {}, locale)),
    ...BUILT_IN_TEMPLATES.filter((entry) => entry.format === 'double').map((entry) => h('button', {
      type: 'button',
      class: 'menu-item',
      role: 'menuitem',
      dataset: { tooltipKey: 'dynamic.menuBuiltIn', templateId: entry.id },
      onclick: () => loadBuiltIn(entry),
    }, getTemplateName(entry, locale))),
  );
}

function loadBuiltIn(entry) {
  closeNewMenu();
  const name = getTemplateName(entry);
  try {
    store.replaceTemplate(validateTemplate(builtInTemplate(entry)));
    showView('edit');
    showSidebar('label');
    toast(t('toasts.templateLoaded', { name }), 'info', undoToastAction());
  } catch (e) {
    showError(t('dialog.errorInvalidTemplateTitle', { name }), e.message);
  }
}

document.addEventListener('click', (event) => {
  if (newMenu.open && !newMenu.contains(event.target)) closeNewMenu();
  if (mobileMoreMenu?.open && !mobileMoreMenu.contains(event.target)) closeMobileMoreMenu();
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (newMenu.open) closeNewMenu();
  if (mobileMoreMenu?.open) closeMobileMoreMenu();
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
  store.update((tpl) => { tpl.elements.push(element); });
  showView('edit');
  store.select([element.id]);
  if (isMobile()) {
    setMobileView('canvas');
    toast(t('toasts.elementAddedMobile'));
  } else {
    showSidebar('element');
  }
}

const fileInput = $('#template-file');
fileInput.addEventListener('change', async () => {
  const [file] = fileInput.files;
  fileInput.value = '';
  if (file) importTemplate(await file.text(), file.name);
});

if (svgFileInput) {
  svgFileInput.addEventListener('change', async () => {
    const [file] = svgFileInput.files;
    svgFileInput.value = '';
    if (file) await importSvgFile(file);
  });
}

function cycleZoom() {
  if (editor.isFit()) {
    editor.setZoom(1);
  } else {
    const s = editor.getScale();
    if (Math.abs(s - 1) < 0.05) editor.setZoom(2);
    else if (Math.abs(s - 2) < 0.05) editor.setZoom(4);
    else editor.zoomFit();
  }
}

const actions = {
  import: () => fileInput.click(),
  export: exportTemplate,
  'open-gallery': () => templateGallery.open(),
  'open-symbols': () => symbolPicker.open(),
  'import-svg': () => svgFileInput?.click(),
  'open-printer': () => showSidebar('printer', { focusMobile: true }),
  'quick-print': () => {
    showSidebar('printer', { focusMobile: true });
    printer.printCurrent();
  },
  'more-gallery': () => { closeMobileMoreMenu(); templateGallery.open(); },
  'more-import': () => { closeMobileMoreMenu(); fileInput.click(); },
  'more-export': () => { closeMobileMoreMenu(); exportTemplate(); },
  'more-printer': () => { closeMobileMoreMenu(); showSidebar('printer', { focusMobile: true }); },
  'more-install': () => { closeMobileMoreMenu(); pwaInstallBtn?.click(); },
  'more-help': () => { closeMobileMoreMenu(); $('#help-toggle')?.click(); },
  undo: () => store.undo(),
  redo: () => store.redo(),
  'zoom-in': () => editor.zoomBy(1.25),
  'zoom-out': () => editor.zoomBy(0.8),
  'zoom-fit': () => editor.zoomFit(),
  'zoom-cycle': cycleZoom,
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
const rulersBox = $('#rulers');
rulersBox.checked = store.state.settings.showRulers !== false;
rulersBox.addEventListener('change', () => store.setSettings({ showRulers: rulersBox.checked }));

const tooltipsEnabled = $('#tooltips-enabled');
const tooltipDelayRange = $('#tooltip-delay-range');
const tooltipDelayInput = $('#tooltip-delay');
const tooltipDelayError = $('#tooltip-delay-error');

function renderLanguageSetting() {
  if (!languageSelect) return;
  const saved = store.state.settings.language;
  languageSelect.value = saved === 'en' || saved === 'de' ? saved : 'system';
}

if (languageSelect) {
  languageSelect.addEventListener('change', () => {
    const val = languageSelect.value;
    const language = val === 'en' || val === 'de' ? val : null;
    store.setSettings({ language });
    setLocale(resolveLocale(language));
  });
}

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
  tooltipDelayError.textContent = valid ? '' : t('settings.tooltipDelayError');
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
renderLanguageSetting();
renderTooltipSettings();

function updateToolbar() {
  $('[data-action="undo"]').disabled = !store.canUndo();
  $('[data-action="redo"]').disabled = !store.canRedo();
}

function updateRecordNav() {
  const { records, activeRecord } = store.state;
  $('#record-nav').hidden = records.length === 0;
  $('#record-label').textContent = t('statusbar.recordLabel', { current: activeRecord + 1, total: records.length });
}

function applyStaticI18n(locale) {
  document.documentElement.lang = locale;
  document.title = t('meta.title', {}, locale);
  document.querySelectorAll('meta[property="og:title"], meta[name="twitter:title"]').forEach((el) => {
    el.setAttribute('content', t('meta.title', {}, locale));
  });
  document.querySelectorAll('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]').forEach((el) => {
    el.setAttribute('content', t('meta.description', {}, locale));
  });
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n, {}, locale);
  });
  document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel, {}, locale));
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    el.setAttribute('title', t(el.dataset.i18nTitle, {}, locale));
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder, {}, locale));
  });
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

// ---- cross-tab language sync ---------------------------------------------------

window.addEventListener('storage', (event) => {
  if (event.key !== SETTINGS_KEY && event.key !== null) return;
  let storedLanguage = null;
  try {
    const raw = event.key === null ? localStorage.getItem(SETTINGS_KEY) : event.newValue;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.language === 'en' || parsed.language === 'de')) {
        storedLanguage = parsed.language;
      }
    }
  } catch {
    storedLanguage = null;
  }
  store.setSettings({ language: storedLanguage });
  setLocale(resolveLocale(storedLanguage));
});

// ---- state changes ------------------------------------------------------------

let warnedStorage = false;
store.subscribe((reason) => {
  if (reason === 'settings') {
    gridSelect.value = String(store.state.settings.gridMm);
    guidesBox.checked = store.state.settings.smartGuides;
    rulersBox.checked = store.state.settings.showRulers !== false;
    renderLanguageSetting();
    renderTooltipSettings();
  }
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
    toast(t('dialog.errorStorageFull'), 'error');
  }
});

renderNewMenu();
applyStaticI18n(getLocale());
globalThis.__bnbCommitStand?.refresh(getLocale());
globalThis.__bnbTheme?.refresh(getLocale());
printer.refreshLocale();
renderLanguageSetting();

showSidebar(currentSidebar);
inspector.render();
updateLabelBadge();
updateToolbar();
updateRecordNav();
setMobileView('canvas');
showView(view);

if (store.state.loadError) showError(t('dialog.errorLoadSavedTitle'), store.state.loadError);
if (!globalThis.qrcode) toast(t('dialog.errorQrLibMissing'), 'error');
if (!globalThis.niimbluelib) toast(t('dialog.errorNiimLibMissing'), 'error');
const help = initHelp();
const tooltips = initTooltips(store);

onLocaleChange((locale) => {
  applyStaticI18n(locale);
  renderNewMenu();
  globalThis.__bnbCommitStand?.refresh(locale);
  globalThis.__bnbTheme?.refresh(locale);
  syncToolbarView($('#canvas-toolbar'), view, splitView, locale);
  updateZoomReadout({ scale: editor.getScale(), isFit: editor.isFit() });
  updateRecordNav();
  updateLabelBadge();
  renderLanguageSetting();
  renderTooltipSettings();
  symbolPicker.refreshLocale();
  templateGallery.refreshLocale();
  inspector.refreshLocale();
  batch.refreshLocale();
  editor.refreshLocale();
  printer.refreshLocale();
  help.refreshLocale();
  tooltips.refresh(locale);
});

initPwa({ toast });
document.body.dataset.ready = 'true';
