import { getLocale, onLocaleChange, t } from '../i18n/index.js';
import { BUILT_IN_TEMPLATES, getTemplateName } from '../data/templates.js';

export const tooltipSelector = 'button, a[href], input:not([type="hidden"]):not([type="file"]), select, textarea, [data-hit], [data-handle], .editor-svg, .toast';

const ID_TOOLTIP_KEYS = {
  'help-toggle': 'tooltips.controls.helpToggle',
  'pwa-install': 'tooltips.controls.pwaInstall',
  'theme-setting': 'tooltips.controls.themeSetting',
  'tooltips-enabled': 'tooltips.controls.tooltipsEnabled',
  'tooltip-delay-range': 'tooltips.controls.tooltipDelayRange',
  grid: 'tooltips.controls.grid',
  guides: 'tooltips.controls.guides',
  rulers: 'tooltips.controls.rulers',
  'split-toggle': 'tooltips.controls.splitToggle',
  'sidebar-collapse': 'tooltips.controls.sidebarCollapse',
  'sidebar-expand': 'tooltips.controls.sidebarExpand',
  'sidebar-resizer': 'tooltips.actions.sidebar-resizer',
  'language-setting': 'tooltips.actions.language-setting',
  'status-warnings': 'tooltips.actions.status-warnings',
};

const KNOWN_ACTION_KEYS = new Set([
  'new', 'import', 'export', 'save-custom', 'undo', 'redo', 'duplicate', 'delete', 'group', 'ungroup',
  'zoom-in', 'zoom-out', 'zoom-fit', 'zoom-cycle', 'record-prev', 'record-next',
  'open-printer', 'quick-print', 'open-gallery', 'more-gallery', 'more-import', 'more-save-custom',
  'more-export', 'more-printer', 'more-install', 'more-help', 'open-symbols', 'import-svg',
  'export-storage', 'clear-storage',
]);

const KNOWN_ADD_KEYS = new Set(['text', 'rect', 'ellipse', 'line', 'qr', 'barcode']);
const KNOWN_VIEW_KEYS = new Set(['edit', 'sim', 'batch']);
const KNOWN_PANEL_KEYS = new Set(['element', 'label', 'printer', 'settings']);
const KNOWN_MOBILE_KEYS = new Set(['canvas', 'element', 'label', 'printer', 'batch', 'settings']);
const KNOWN_GALLERY_FILTERS = new Set(['all', 'single', 'double', 'user']);
const KNOWN_BATCH_FILTERS = new Set(['all', 'selected', 'warnings']);
const KNOWN_FIELDS = new Set([
  'name', 'rotationDeg', 'textColor', 'background', 'textBackground', 'strokeColor', 'lineColor',
  'svgBackground', 'paddingMm', 'fontStyle', 'underline', 'textTransform',
  'letterSpacingMm', 'svgThreshold', 'svgInvert', 'x', 'y', 'w', 'h', 'widthMm', 'heightMm',
  'x1', 'y1', 'x2', 'y2', 'value', 'fontSizePt', 'fontWeight', 'fontFamily', 'align',
  'verticalAlign', 'lineHeight', 'overflow', 'cornerRadiusMm', 'strokeWidthMm', 'strokeAlign',
  'fill', 'lineStyle', 'errorCorrection', 'quietZoneModules', 'showText', 'locked', 'dpi',
  'density', 'density-range', 'threshold', 'threshold-range', 'sim-threshold', 'invert',
  'btAutoConnect', 'btDiagnostics', 'taskType', 'printDirection', 'printheadPx', 'offsetXMm',
  'offsetYMm', 'calRotationDeg', 'scaleX', 'scaleY', 'copies', 'layout-mode',
  'layout-carrierWidthMm', 'layout-carrierHeightMm', 'layout-count', 'layout-rotation',
  'layout-rows', 'layout-columns', 'layout-gapXmm', 'layout-gapYmm', 'layout-margin-top',
  'layout-margin-right', 'layout-margin-bottom', 'layout-margin-left', 'layout-showGuides',
  'tooltip-delay',
]);

function resolveTooltipKey(rawKey) {
  if (!rawKey) return null;
  if (rawKey.startsWith('tooltips.')) return rawKey;
  return `tooltips.${rawKey}`;
}

export function tooltipText(node, locale = getLocale()) {
  if (!node) return null;
  const { dataset = {} } = node;

  // Dynamic parameter-based tooltips resolved strictly from data attributes.
  if (dataset.tooltipKey) {
    const key = resolveTooltipKey(dataset.tooltipKey);
    if (dataset.tooltipKey === 'dynamic.preset' || dataset.presetName) {
      return t('tooltips.dynamic.preset', { name: dataset.tooltipParam || dataset.presetName || node.textContent.trim() }, locale);
    }
    if (dataset.tooltipKey === 'dynamic.menuNewPreset') {
      return t('tooltips.dynamic.menuNewPreset', { name: dataset.tooltipParam || dataset.presetName || '' }, locale);
    }
    if (dataset.tooltipKey === 'dynamic.menuBuiltIn') {
      const entry = BUILT_IN_TEMPLATES.find((item) => item.id === dataset.templateId);
      const name = entry ? getTemplateName(entry, locale) : (dataset.tooltipParam || '');
      return t('tooltips.dynamic.menuBuiltIn', { name }, locale);
    }
    if (dataset.tooltipKey === 'dynamic.mapping') {
      const field = dataset.tooltipParam || dataset.field || '';
      return t('tooltips.dynamic.mapping', { placeholder: `{{${field}}}` }, locale);
    }
    const resolved = t(key, dataset.tooltipParam ? { name: dataset.tooltipParam } : {}, locale);
    if (resolved !== key) return resolved;
  }

  if (node.id === 'theme-toggle') {
    const isDark = globalThis.document?.documentElement?.dataset?.theme === 'dark';
    return t(isDark ? 'tooltips.dynamic.themeToggleLight' : 'tooltips.dynamic.themeToggleDark', {}, locale);
  }

  if (dataset.action && KNOWN_ACTION_KEYS.has(dataset.action)) {
    return t(`tooltips.actions.${dataset.action}`, {}, locale);
  }
  if (dataset.add && KNOWN_ADD_KEYS.has(dataset.add)) {
    return t(`tooltips.add.${dataset.add}`, {}, locale);
  }
  if (dataset.view && KNOWN_VIEW_KEYS.has(dataset.view)) {
    return t(`tooltips.views.${dataset.view}`, {}, locale);
  }
  if (dataset.panel && KNOWN_PANEL_KEYS.has(dataset.panel)) {
    return t(`tooltips.panels.${dataset.panel}`, {}, locale);
  }
  if (dataset.mobile && KNOWN_MOBILE_KEYS.has(dataset.mobile)) {
    return t(`tooltips.mobile.${dataset.mobile}`, {}, locale);
  }
  if (dataset.galleryFilter && KNOWN_GALLERY_FILTERS.has(dataset.galleryFilter)) {
    return t(`tooltips.galleryFilters.${dataset.galleryFilter}`, {}, locale);
  }
  if (dataset.filter && KNOWN_BATCH_FILTERS.has(dataset.filter)) {
    return t(`tooltips.batchFilters.${dataset.filter}`, {}, locale);
  }
  if (dataset.templateId) {
    const entry = BUILT_IN_TEMPLATES.find((item) => item.id === dataset.templateId);
    const name = entry ? getTemplateName(entry, locale) : dataset.templateId;
    return t('tooltips.dynamic.menuBuiltIn', { name }, locale);
  }
  if (dataset.presetSize) {
    return t('tooltips.dynamic.menuNewPreset', { name: dataset.presetSize }, locale);
  }
  if (dataset.presetName) {
    return t('tooltips.dynamic.preset', { name: dataset.presetName }, locale);
  }
  if (dataset.field) {
    return t('tooltips.dynamic.mapping', { placeholder: `{{${dataset.field}}}` }, locale);
  }
  if (dataset.handle) return t('tooltips.dynamic.handle', {}, locale);
  if (dataset.hit) {
    return t(node.classList?.contains('locked') ? 'tooltips.dynamic.hitLocked' : 'tooltips.dynamic.hit', {}, locale);
  }
  if (node.classList?.contains('editor-svg')) return t('tooltips.dynamic.editorSvg', {}, locale);
  if (node.classList?.contains('toast')) return t('tooltips.dynamic.toast', {}, locale);
  if (node.classList?.contains('toast-action')) return t('tooltips.dynamic.toastAction', {}, locale);
  if (node.classList?.contains('batch-search')) return t('tooltips.controls.batchSearch', {}, locale);
  if (node.classList?.contains('picker-search')) return t('tooltips.controls.pickerSearch', {}, locale);
  if (node.classList?.contains('gallery-save-name')) return t('tooltips.controls.gallerySaveName', {}, locale);
  if (node.classList?.contains('symbol-tile')) {
    return node.getAttribute('aria-label') || t('tooltips.dynamic.symbolTileFallback', {}, locale);
  }
  if (node.classList?.contains('gallery-preview-btn')) {
    return node.getAttribute('aria-label') || t('tooltips.dynamic.galleryPreviewFallback', {}, locale);
  }
  if (node.classList?.contains('repo-link')) return t('tooltips.controls.repoLink', {}, locale);
  if (node.classList?.contains('preview')) return t('tooltips.dynamic.previewCard', {}, locale);
  if (node.matches?.('.card input[type="checkbox"]')) return t('tooltips.dynamic.cardCheckbox', {}, locale);
  if (node.matches?.('.card input[type="number"]')) return t('tooltips.dynamic.cardCopies', {}, locale);
  if (node.matches?.('.import textarea')) return t('tooltips.dynamic.batchTextarea', {}, locale);
  if (node.matches?.('.menu-trigger#new-menu-trigger, details#new-menu > summary')) {
    return t('tooltips.controls.newMenuTrigger', {}, locale);
  }
  if (node.matches?.('details#save-menu > summary')) {
    return t('tooltips.controls.saveMenuTrigger', {}, locale);
  }
  if (node.matches?.('details#mobile-more-menu > summary')) {
    return t('tooltips.controls.mobileMoreTrigger', {}, locale);
  }
  if (node.id && ID_TOOLTIP_KEYS[node.id]) {
    return t(ID_TOOLTIP_KEYS[node.id], {}, locale);
  }
  if (node.name?.startsWith('margin-')) return t('tooltips.dynamic.margin', {}, locale);
  if (node.name && KNOWN_FIELDS.has(node.name)) {
    return t(`tooltips.fields.${node.name}`, {}, locale);
  }
  return node.getAttribute?.('data-tooltip') || node.getAttribute?.('title') || null;
}

export function initTooltips(store) {
  const tip = document.createElement('div');
  tip.id = 'control-tooltip';
  tip.className = 'control-tooltip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.append(tip);
  let active = null;
  let pending = null;
  let timer = null;
  let fadeTimer = null;
  let tipGeneration = 0;
  const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const enabled = () => store?.state.settings.tooltipsEnabled !== false;
  const delay = () => Math.max(0, Math.min(2000, store?.state.settings.tooltipDelayMs ?? 500));

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  function detachDescription() {
    if (!active) return;
    const ids = (active.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== tip.id);
    if (ids.length) active.setAttribute('aria-describedby', ids.join(' '));
    else active.removeAttribute('aria-describedby');
  }

  function hide() {
    clearTimer();
    pending = null;
    if (fadeTimer) clearTimeout(fadeTimer);
    fadeTimer = null;
    tipGeneration++;
    detachDescription();
    active = null;
    if (reducedMotion()) {
      tip.hidden = true;
      tip.classList.remove('is-visible');
      return;
    }
    tip.classList.remove('is-visible');
    fadeTimer = setTimeout(() => {
      tip.hidden = true;
      fadeTimer = null;
    }, 150);
  }

  function annotate(root, locale = getLocale()) {
    const nodes = [...root.querySelectorAll(tooltipSelector)];
    if (root.matches?.(tooltipSelector)) nodes.unshift(root);
    for (const node of nodes) {
      const text = tooltipText(node, locale);
      if (!text) continue;
      const existingTitle = node.getAttribute('title');
      if (
        existingTitle
        && !node.getAttribute('aria-label')
        && !node.getAttribute('aria-labelledby')
        && !/[A-Za-zÄÖÜäöüß0-9]/.test(node.textContent || '')
      ) {
        node.setAttribute('aria-label', existingTitle);
      }
      node.setAttribute('data-tooltip', text);
      node.removeAttribute('title');
      if (node === active) tip.textContent = text;
    }
  }

  function refresh(locale = getLocale()) {
    annotate(document.body, locale);
    if (active && active.isConnected) {
      const next = tooltipText(active, locale);
      if (next) tip.textContent = next;
    }
  }

  function show(node) {
    clearTimer();
    if (fadeTimer) clearTimeout(fadeTimer);
    fadeTimer = null;
    if (active || !tip.hidden) {
      detachDescription();
      active = null;
      tip.classList.remove('is-visible');
      tip.hidden = true;
    }
    pending = node;
    if (!enabled() || !node || !node.isConnected) {
      hide();
      return;
    }
    const text = tooltipText(node);
    if (!text) {
      hide();
      return;
    }
    detachDescription();
    active = null;
    const generation = ++tipGeneration;
    const request = () => {
      if (generation !== tipGeneration || pending !== node || !enabled() || !node.isConnected) return;
      tipGeneration++;
      active = node;
      pending = null;
      tip.textContent = text;
      const descriptions = node.getAttribute('aria-describedby');
      node.setAttribute('aria-describedby', [descriptions, tip.id].filter(Boolean).join(' '));
      (node.closest('dialog[open]') || document.body).append(tip);
      tip.hidden = false;
      tip.classList.remove('is-visible');
      const rect = node.getBoundingClientRect();
      const left = Math.max(8, Math.min(rect.left, innerWidth - tip.offsetWidth - 8));
      const top = rect.bottom + 8 + tip.offsetHeight <= innerHeight - 8
        ? rect.bottom + 8 : Math.max(8, rect.top - tip.offsetHeight - 8);
      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
      if (!reducedMotion()) requestAnimationFrame(() => {
        if (active === node && !tip.hidden) tip.classList.add('is-visible');
      });
      else tip.classList.add('is-visible');
    };
    if (delay() === 0) request();
    else timer = setTimeout(request, delay());
  }

  const target = (event) => event.target.closest?.(tooltipSelector);
  document.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch' || event.buttons) return;
    const node = target(event);
    if (node !== active) show(node);
  });
  document.addEventListener('pointerout', (event) => {
    const node = target(event);
    if (node && (!event.relatedTarget || !node.contains(event.relatedTarget))) hide();
  });
  document.addEventListener('focusin', (event) => show(target(event)));
  document.addEventListener('focusout', hide);
  document.addEventListener('pointerdown', hide);
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') hide(); }, true);
  document.addEventListener('scroll', hide, true);
  window.addEventListener('resize', hide);
  if (store) store.subscribe((reason) => {
    if (reason !== 'settings') return;
    const targetNode = active || pending || document.activeElement?.closest?.(tooltipSelector);
    if (!enabled()) hide();
    else if (targetNode) show(targetNode);
  });
  const unsubscribeLocale = onLocaleChange((locale) => refresh(locale));
  annotate(document.body);
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'attributes') annotate(mutation.target);
      else for (const node of mutation.addedNodes) {
        if (node.nodeType === 1 && node !== tip) annotate(node);
      }
    }
    if (active && (!active.isConnected || active.closest('dialog:not([open])'))) hide();
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['title'] });

  return {
    annotate,
    refresh,
    destroy() {
      unsubscribeLocale();
    },
  };
}
