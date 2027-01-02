/** App initialisation and wiring of header, 4-tab sidebar, editor, batch and printer panels. */
import {
  clearLocalStorage,
  createStore,
  exportLocalStorage,
  loadRecentDrafts,
  loadUserTemplates,
  makeUniqueTemplateName,
  removeDraftsForTemplate,
  renameDraftsForTemplate,
  resolveRecentDraft,
  saveRecentDrafts,
  saveUserTemplates,
  SETTINGS_KEY,
  upsertRecentDraft,
  upsertUserTemplate,
} from './state.js';
import { createElement, createDefaultTemplate, parseTemplateJson, validateTemplate, PRESETS } from './model/schema.js';
import { BUILT_IN_TEMPLATES, builtInTemplate } from './data/templates.js';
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

let initialLanguage = null;
try {
  const rawSettings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
  if (rawSettings?.language === 'en' || rawSettings?.language === 'de') initialLanguage = rawSettings.language;
} catch {
  // Ignore malformed settings or unavailable storage; fall back to browser locale.
}
// Resolve initial locale before createStore() so validation errors on reload use the active language.
setLocale(resolveLocale(initialLanguage));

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

function insertSvgElement(svgData, viewBox, name, invert = false, fitOptions = {}, background = 'white') {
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
  element.background = background === 'none' || background === 'black' || background === 'white' ? background : 'white';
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
    insertSvgElement(svgData, viewBox, baseName, false, { maxRatio: 0.7 }, 'white');
    toast(t('toasts.svgImported', { name: baseName }), 'info', undoToastAction());
  } catch (e) {
    showError(t('dialog.errorSvgRejectedTitle'), e.message);
  }
}

const symbolPicker = createSymbolPicker({
  onSelect: (symbol) => {
    try {
      const { svgData, viewBox } = sanitizeSvg(symbol.svgData);
      const background = symbol.background ?? (symbol.invert ? 'black' : 'white');
      insertSvgElement(svgData, viewBox, symbol.name, Boolean(symbol.invert), { maxRatio: 0.6, maxMm: 10 }, background);
      toast(t('toasts.symbolInserted', { name: symbol.name }), 'info', undoToastAction());
    } catch (e) {
      showError(t('dialog.errorSymbolInsertTitle'), e.message);
    }
  },
});

const templateGallery = createTemplateGallery({
  store,
  onLoad: async (tpl, { name, source }) => {
    const ok = await confirmReplaceDraft();
    if (!ok) return false;
    openTemplateInEditor(tpl, { name, source, isModified: false });
    toast(t('toasts.templateLoaded', { name }));
    return true;
  },
  onSaved: (entry) => {
    const draftId = recordRecentDraft({
      name: entry.name,
      source: { kind: 'user', templateId: entry.id },
      isModified: false,
    });
    store.markExplicitlySaved({ source: { kind: 'user', templateId: entry.id }, name: entry.name, draftId });
    renderNewMenu();
  },
  onRename: (id, newName) => {
    const current = loadRecentDrafts(localStorage).items;
    const renamed = renameDraftsForTemplate(current, id, newName);
    saveRecentDrafts(localStorage, renamed);
    if (store.activeDraftMeta.source?.kind === 'user' && store.activeDraftMeta.source?.templateId === id) {
      store.setActiveDraftMeta({ name: newName });
    }
    renderNewMenu();
  },
  onDelete: (id) => {
    const current = loadRecentDrafts(localStorage).items;
    const next = removeDraftsForTemplate(current, id);
    const saved = next.length === current.length || saveRecentDrafts(localStorage, next);
    if (store.activeDraftMeta.source?.kind === 'user' && store.activeDraftMeta.source?.templateId === id) {
      store.setActiveDraftMeta({ source: { kind: 'free' }, draftId: null });
    }
    renderNewMenu();
    return saved;
  },
  onImportFiles: () => fileInput.click(),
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

// ---- template files & drafts ---------------------------------------------------

const unsavedDialog = $('#unsaved-dialog');
const saveTemplateDialog = $('#save-template-dialog');
const saveTemplateNameInput = $('#save-template-name');
const saveTemplateConfirm = $('#save-template-confirm');
const draftStatusEl = $('#draft-status');
const saveMenu = $('#save-menu');

function closeSaveMenu() {
  if (saveMenu) saveMenu.open = false;
}

function showError(title, message) {
  $('#dialog-title').textContent = title;
  $('#dialog-message').textContent = message;
  $('#dialog').showModal();
}

function formatDraftTimestamp(iso) {
  if (!iso) return '';
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString(getLocale(), { dateStyle: 'short', timeStyle: 'short' });
  } catch {
    return '';
  }
}

function updateDraftStatus() {
  if (!draftStatusEl) return;
  const status = store.draftSaveStatus;
  draftStatusEl.classList.toggle('is-error', status === 'error');
  draftStatusEl.classList.toggle('is-saved', status === 'saved');
  if (status === 'error') {
    draftStatusEl.textContent = t('drafts.statusError');
  } else if (status === 'saved') {
    const time = formatDraftTimestamp(store.draftSavedAt);
    draftStatusEl.textContent = time ? t('drafts.statusSavedAt', { time }) : t('drafts.statusSaved');
  } else {
    draftStatusEl.textContent = '';
  }
}

function recordRecentDraft({ id = null, name, source, isModified, template = null }) {
  const current = loadRecentDrafts(localStorage).items;
  try {
    const result = upsertRecentDraft(current, {
      id: id || undefined,
      name,
      source,
      isModified,
      template: isModified ? template : undefined,
    });
    if (!saveRecentDrafts(localStorage, result.items)) {
      return null;
    }
    if (result.evicted.length > 0) {
      toast(t('drafts.evictedNotice', { count: result.evicted.length }));
    }
    return result.entry.id;
  } catch {
    return null;
  }
}

function syncCurrentDraftSnapshot() {
  if (!store.isDirtySinceExplicitSave) return;
  const meta = store.activeDraftMeta;
  const fallbackName = meta.name || `${store.state.template.label.widthMm}×${store.state.template.label.heightMm} mm`;
  const existingDraftId = meta.draftId && loadRecentDrafts(localStorage).items.some((e) => e.id === meta.draftId && e.isModified)
    ? meta.draftId
    : null;
  const nextId = recordRecentDraft({
    id: existingDraftId,
    name: fallbackName,
    source: meta.source,
    isModified: true,
    template: store.state.template,
  });
  if (nextId && nextId !== meta.draftId) {
    store.setActiveDraftMeta({ draftId: nextId, name: fallbackName });
  }
}

function openTemplateInEditor(template, { name, source, isModified = false, draftId = null }) {
  const resolvedDraftId = source?.kind === 'free' && !isModified
    ? null
    : (draftId ?? recordRecentDraft({ name, source, isModified, template: isModified ? template : null }));
  store.replaceTemplate(template, { source, name, draftId: resolvedDraftId, dirty: isModified });
  showView('edit');
  showSidebar('label');
  renderNewMenu();
}

function promptSaveCustomTemplate(initialName = '') {
  return new Promise((resolve) => {
    let pendingOverwrite = null;
    saveTemplateNameInput.value = initialName || store.activeDraftMeta.name || '';
    saveTemplateConfirm.hidden = true;
    saveTemplateConfirm.replaceChildren();

    const cleanup = (result) => {
      saveTemplateDialog.removeEventListener('cancel', onCancel);
      $('#save-template-submit').removeEventListener('click', onSubmit);
      $('#save-template-cancel').removeEventListener('click', onCancel);
      saveTemplateNameInput.removeEventListener('input', onInput);
      saveTemplateNameInput.removeEventListener('keydown', onKeydown);
      if (saveTemplateDialog.open) saveTemplateDialog.close();
      resolve(result);
    };

    const doSave = (cleanName) => {
      try {
        const current = loadUserTemplates(localStorage).items;
        const result = upsertUserTemplate(current, cleanName, store.state.template);
        if (!saveUserTemplates(localStorage, result.items)) {
          toast(t('gallery.storageFull'), 'error');
          return;
        }
        const draftId = recordRecentDraft({
          name: result.entry.name,
          source: { kind: 'user', templateId: result.entry.id },
          isModified: false,
        });
        store.markExplicitlySaved({
          source: { kind: 'user', templateId: result.entry.id },
          name: result.entry.name,
          draftId,
        });
        templateGallery.refresh();
        renderNewMenu();
        toast(t(result.replaced ? 'gallery.overwritten' : 'gallery.saved', { name: result.entry.name }));
        cleanup(true);
      } catch (e) {
        toast(e.message, 'error');
      }
    };

    const renderOverwrite = () => {
      if (!pendingOverwrite) {
        saveTemplateConfirm.hidden = true;
        saveTemplateConfirm.replaceChildren();
        return;
      }
      saveTemplateConfirm.hidden = false;
      saveTemplateConfirm.replaceChildren(
        h('span', {}, t('gallery.existsPrompt', { name: pendingOverwrite })),
        h('button', {
          type: 'button',
          class: 'primary',
          onclick: () => doSave(pendingOverwrite),
        }, t('common.overwrite')),
        h('button', {
          type: 'button',
          onclick: () => {
            pendingOverwrite = null;
            renderOverwrite();
          },
        }, t('common.cancel')),
      );
    };

    const onInput = () => {
      pendingOverwrite = null;
      renderOverwrite();
    };
    const onSubmit = () => {
      const cleanName = saveTemplateNameInput.value.trim();
      if (!cleanName) {
        toast(t('gallery.enterName'), 'error');
        saveTemplateNameInput.focus();
        return;
      }
      const exists = loadUserTemplates(localStorage).items.some((e) => e.name.toLowerCase() === cleanName.toLowerCase());
      if (exists && pendingOverwrite !== cleanName) {
        pendingOverwrite = cleanName;
        renderOverwrite();
        return;
      }
      doSave(cleanName);
    };
    const onKeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onSubmit();
      }
    };
    const onCancel = (e) => {
      e?.preventDefault?.();
      cleanup(false);
    };

    saveTemplateDialog.addEventListener('cancel', onCancel);
    $('#save-template-submit').addEventListener('click', onSubmit);
    $('#save-template-cancel').addEventListener('click', onCancel);
    saveTemplateNameInput.addEventListener('input', onInput);
    saveTemplateNameInput.addEventListener('keydown', onKeydown);
    saveTemplateDialog.showModal();
    saveTemplateNameInput.focus();
    saveTemplateNameInput.select();
  });
}

function confirmReplaceDraft() {
  if (!store.isDirtySinceExplicitSave) return Promise.resolve(true);
  return new Promise((resolve) => {
    const saveBtn = $('#unsaved-save');
    const discardBtn = $('#unsaved-discard');
    const cancelBtn = $('#unsaved-cancel');

    const cleanup = (result) => {
      unsavedDialog.removeEventListener('cancel', onCancel);
      saveBtn.removeEventListener('click', onSave);
      discardBtn.removeEventListener('click', onDiscard);
      cancelBtn.removeEventListener('click', onCancel);
      if (unsavedDialog.open) unsavedDialog.close();
      resolve(result);
    };
    const onSave = async () => {
      if (unsavedDialog.open) unsavedDialog.close();
      const saved = await promptSaveCustomTemplate();
      cleanup(saved);
    };
    const onDiscard = () => cleanup(true);
    const onCancel = (e) => {
      e?.preventDefault?.();
      cleanup(false);
    };

    unsavedDialog.addEventListener('cancel', onCancel);
    saveBtn.addEventListener('click', onSave);
    discardBtn.addEventListener('click', onDiscard);
    cancelBtn.addEventListener('click', onCancel);
    unsavedDialog.showModal();
  });
}

function baseNameFromFilename(name) {
  return String(name ?? '').replace(/\.json$/i, '').trim() || t('gallery.defaultTemplateName');
}

async function importTemplateFiles(fileList) {
  const files = [...(fileList ?? [])].filter(Boolean);
  if (!files.length) return;

  if (files.length === 1) {
    const [file] = files;
    let text;
    try {
      text = await file.text();
    } catch (e) {
      showError(t('dialog.errorImportRejectedTitle', { name: file.name }), e?.message ?? String(e));
      return;
    }
    let validated;
    try {
      validated = parseTemplateJson(text);
    } catch (e) {
      showError(t('dialog.errorImportRejectedTitle', { name: file.name }), e.message);
      return;
    }
    const ok = await confirmReplaceDraft();
    if (!ok) return;

    const existing = loadUserTemplates(localStorage).items;
    const baseName = baseNameFromFilename(file.name);
    const uniqueName = makeUniqueTemplateName(existing, baseName);
    const result = upsertUserTemplate(existing, uniqueName, validated);
    if (!saveUserTemplates(localStorage, result.items)) {
      showError(
        t('dialog.errorImportRejectedTitle', { name: file.name }),
        t('gallery.storageFull'),
      );
      return;
    }
    openTemplateInEditor(validated, {
      name: result.entry.name,
      source: { kind: 'user', templateId: result.entry.id },
      isModified: false,
    });
    templateGallery.refresh();
    toast(uniqueName !== baseName
      ? t('toasts.templateImportedRenamed', { file: file.name, name: uniqueName })
      : t('toasts.templateImported', { name: result.entry.name }));
    return;
  }

  // Multi-import: keep editor untouched and never trigger unsaved-changes warning.
  const existingState = loadUserTemplates(localStorage);
  let working = existingState.items;
  let savedCount = 0;
  const renamed = [];
  const errors = [];

  for (const file of files) {
    let text;
    try {
      text = await file.text();
    } catch (e) {
      errors.push(`${file.name}: ${e?.message ?? String(e)}`);
      continue;
    }
    let validated;
    try {
      validated = parseTemplateJson(text);
    } catch (e) {
      errors.push(`${file.name}: ${e.message}`);
      continue;
    }
    const baseName = baseNameFromFilename(file.name);
    const uniqueName = makeUniqueTemplateName(working, baseName);
    const result = upsertUserTemplate(working, uniqueName, validated);
    if (!saveUserTemplates(localStorage, result.items)) {
      errors.push(`${file.name}: ${t('gallery.storageFull')}`);
      continue;
    }
    working = result.items;
    savedCount += 1;
    if (uniqueName !== baseName) renamed.push(`${file.name} → ${uniqueName}`);
  }

  templateGallery.refresh();
  if (savedCount > 0) {
    const suffix = renamed.length ? ` (${renamed.join(', ')})` : '';
    toast(t('toasts.templatesMultiImported', { count: savedCount, suffix }));
  }
  if (errors.length > 0) {
    showError(t('dialog.errorMultiImportTitle'), errors.join('\n\n'));
  }
}

function exportTemplate() {
  const { template } = store.state;
  const { widthMm, heightMm } = template.label;
  downloadBlob(
    new Blob([`${JSON.stringify(template, null, 2)}\n`], { type: 'application/json' }),
    `etikett-${widthMm}x${heightMm}.json`,
  );
  store.markExplicitlySaved();
  updateDraftStatus();
}

async function openFiles(fileList) {
  const files = [...(fileList ?? [])].filter(Boolean);
  if (!files.length) return;
  const templateJsonFiles = [];
  for (const file of files) {
    if (isSvgFile(file) || /\.(png|jpe?g|gif|webp|bmp|tiff?)$/i.test(file.name)) {
      await importSvgFile(file);
      continue;
    }
    if (/\.json$/i.test(file.name)) {
      try {
        const text = await file.text();
        const trimmed = text.replace(/^\uFEFF/, '').trimStart();
        if (trimmed.startsWith('[')) {
          showView('batch');
          batch.importText(text, file.name);
        } else {
          templateJsonFiles.push(file);
        }
      } catch (e) {
        showError(t('dialog.errorImportRejectedTitle', { name: file.name }), e?.message ?? String(e));
      }
      continue;
    }
    if (/\.(csv|tsv|txt)$/i.test(file.name)) {
      const text = await file.text();
      showView('batch');
      batch.importText(text, file.name);
      continue;
    }
    toast(t('dialog.errorUnsupportedFileType', { name: file.name }), 'error');
  }
  if (templateJsonFiles.length) await importTemplateFiles(templateJsonFiles);
}

// Only file drops are intercepted; dragging text into inputs keeps working.
const hasFiles = (event) => [...(event.dataTransfer?.types ?? [])].includes('Files');
window.addEventListener('dragover', (event) => {
  if (hasFiles(event)) event.preventDefault();
});
window.addEventListener('drop', (event) => {
  if (!hasFiles(event)) return;
  event.preventDefault();
  if (event.dataTransfer.files?.length) openFiles(event.dataTransfer.files);
});

// ---- header New / Save menus --------------------------------------------------

const newMenu = $('#new-menu');
const newMenuList = $('#new-menu-list');
const undoToastAction = () => ({ label: t('common.undo'), onClick: () => store.undo() });

function closeNewMenu() {
  newMenu.open = false;
}

function renderNewMenu() {
  const locale = getLocale();
  const drafts = loadRecentDrafts(localStorage).items;
  const userTemplates = loadUserTemplates(localStorage).items;
  const draftButtons = drafts.map((entry) => {
    const resolved = resolveRecentDraft(entry, userTemplates, BUILT_IN_TEMPLATES, builtInTemplate);
    if (!resolved) return null;
    const isResume = resolved.mode === 'resume';
    const modeLabel = t(isResume ? 'drafts.modeResume' : 'drafts.modeCopy', {}, locale);
    const ts = formatDraftTimestamp(entry.updatedAt);
    const displayName = entry.name || resolved.name || t('drafts.unnamed', {}, locale);
    return h('button', {
      type: 'button',
      class: 'menu-item menu-draft-item',
      role: 'menuitem',
      onclick: async () => {
        closeNewMenu();
        const ok = await confirmReplaceDraft();
        if (!ok) return;
        const fresh = resolveRecentDraft(entry, loadUserTemplates(localStorage).items, BUILT_IN_TEMPLATES, builtInTemplate);
        if (!fresh) {
          toast(t('drafts.unavailableError'), 'error');
          renderNewMenu();
          return;
        }
        openTemplateInEditor(fresh.template, {
          name: fresh.name || displayName,
          source: fresh.source,
          isModified: fresh.mode === 'resume',
          draftId: entry.id,
        });
        toast(t(fresh.mode === 'resume' ? 'drafts.resumedToast' : 'drafts.openedCopyToast', { name: fresh.name || displayName }));
      },
    },
    h('span', { class: 'menu-draft-title' }, displayName),
    h('span', { class: 'menu-draft-meta' }, [modeLabel, ts].filter(Boolean).join(' · ')));
  }).filter(Boolean);

  newMenuList.replaceChildren(
    h('div', { class: 'menu-heading' }, t('header.menuBlankHeading', {}, locale)),
    ...PRESETS.map((preset) => h('button', {
      type: 'button',
      class: 'menu-item',
      role: 'menuitem',
      dataset: { tooltipKey: 'dynamic.menuNewPreset', presetSize: preset.name, tooltipParam: preset.name },
      onclick: async () => {
        closeNewMenu();
        const ok = await confirmReplaceDraft();
        if (!ok) return;
        store.setSettings({ preset: preset.id });
        openTemplateInEditor(createDefaultTemplate(preset.id), {
          name: preset.name,
          source: { kind: 'free' },
          isModified: false,
        });
        toast(t('toasts.newTemplateCreated', { name: preset.name }));
      },
    }, t('header.menuNewPreset', { name: preset.name }, locale))),
    h('div', { class: 'menu-sep' }),
    h('div', { class: 'menu-heading' }, t('drafts.recentHeading', {}, locale)),
    ...(draftButtons.length
      ? draftButtons
      : [h('div', { class: 'menu-empty' }, t('drafts.empty', {}, locale))]),
    h('div', { class: 'menu-sep' }),
    h('div', { class: 'menu-note' }, t('drafts.browserOnlyNote', {}, locale)),
  );
}

document.addEventListener('click', (event) => {
  if (newMenu.open && !newMenu.contains(event.target)) closeNewMenu();
  if (saveMenu?.open && !saveMenu.contains(event.target)) closeSaveMenu();
  if (mobileMoreMenu?.open && !mobileMoreMenu.contains(event.target)) closeMobileMoreMenu();
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (newMenu.open) closeNewMenu();
  if (saveMenu?.open) closeSaveMenu();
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
  const files = [...(fileInput.files ?? [])];
  fileInput.value = '';
  if (files.length) await importTemplateFiles(files);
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

function exportBrowserStorage() {
  try {
    const snapshot = exportLocalStorage(localStorage);
    const json = JSON.stringify(snapshot, null, 2);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadBlob(new Blob([json], { type: 'application/json' }), `betterniimblue-localstorage-${stamp}.json`);
    toast(t('settings.exportStorageToast', { count: Object.keys(snapshot).length }));
  } catch (e) {
    toast(t('settings.exportStorageError', { error: e?.message ?? String(e) }), 'error');
  }
}

const clearStorageDialog = $('#clear-storage-dialog');
const clearStorageConfirm = $('#clear-storage-confirm');
const clearStorageCancel = $('#clear-storage-cancel');

function openClearStorageDialog() {
  if (!clearStorageDialog) return;
  if (!clearStorageDialog.open) clearStorageDialog.showModal();
  clearStorageCancel?.focus();
}

clearStorageCancel?.addEventListener('click', () => clearStorageDialog?.close());
clearStorageConfirm?.addEventListener('click', () => {
  clearStorageDialog?.close();
  try {
    clearTimeout(draftSyncTimer);
    draftSyncTimer = null;
    clearLocalStorage(localStorage);
    window.location.reload();
  } catch (e) {
    toast(t('settings.clearStorageError', { error: e?.message ?? String(e) }), 'error');
  }
});
clearStorageDialog?.addEventListener('click', (event) => {
  if (event.target === clearStorageDialog) clearStorageDialog.close();
});

const actions = {
  import: () => fileInput.click(),
  export: () => { closeSaveMenu(); exportTemplate(); },
  'save-custom': () => { closeSaveMenu(); promptSaveCustomTemplate(); },
  'open-gallery': () => templateGallery.open(),
  'open-symbols': () => symbolPicker.open(),
  'import-svg': () => svgFileInput?.click(),
  'export-storage': () => exportBrowserStorage(),
  'clear-storage': () => openClearStorageDialog(),
  'open-printer': () => showSidebar('printer', { focusMobile: true }),
  'quick-print': () => {
    showSidebar('printer', { focusMobile: true });
    printer.printCurrent();
  },
  'more-gallery': () => { closeMobileMoreMenu(); templateGallery.open(); },
  'more-import': () => { closeMobileMoreMenu(); fileInput.click(); },
  'more-save-custom': () => { closeMobileMoreMenu(); promptSaveCustomTemplate(); },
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
let draftSyncTimer = null;
store.subscribe((reason) => {
  if (reason === 'settings') {
    gridSelect.value = String(store.state.settings.gridMm);
    guidesBox.checked = store.state.settings.smartGuides;
    rulersBox.checked = store.state.settings.showRulers !== false;
    renderLanguageSetting();
    renderTooltipSettings();
  }
  if (reason !== 'recordOptions' && reason !== 'draftMeta') editor.render();
  if (reason === 'preview' || reason === 'template' || reason === 'selection') inspector.render();
  if (reason === 'template') {
    printer.refresh();
    updateLabelBadge();
    updateDraftStatus();
    clearTimeout(draftSyncTimer);
    draftSyncTimer = setTimeout(() => {
      syncCurrentDraftSnapshot();
      renderNewMenu();
    }, 300);
  }
  if (reason === 'draftMeta') {
    updateDraftStatus();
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
updateDraftStatus();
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
  updateDraftStatus();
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
