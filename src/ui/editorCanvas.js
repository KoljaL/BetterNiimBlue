/** SVG editor (select, drag, resize, smart guides, nudging) and 1-bit print simulation. */
import { mmToPx, pxToMm, roundMm } from '../model/units.js';
import { elementBoxFromBounds, elementCenter, elementEndpoints, rotatePoint } from '../model/geometry.js';
import { t } from '../i18n/index.js';
import { buildScene, getDefaultServices, warningElementIds, getWarningLabel } from '../render/scene.js';
import { renderScene, svgEl } from '../render/svgRenderer.js';
import { renderPrintCanvas, renderCarrierCanvas, fitToPrinthead } from '../render/printCanvas.js';
import { buildRulerTicks } from '../render/ruler.js';
import { onSvgRasterReady } from '../render/svgRaster.js';
import { calculateLayout } from '../model/layout.js';
import {
  getBounds, unionBounds, translateElement, expandGroups, movableIds, nudge, elementsIntersectingBounds,
  copyElements, duplicateElements, pasteElements, deleteElements, groupElements, ungroupElements,
} from '../state.js';
import { h, isTextInput } from './dom.js';

const PAD_MM = 3;
const MIN_SIZE_MM = 1;
const HANDLES = {
  nw: [0, 0], n: [0.5, 0], ne: [1, 0], e: [1, 0.5], se: [1, 1], s: [0.5, 1], sw: [0, 1], w: [0, 0.5],
};

/**
 * Snaps one axis. `positions` are the moving lines (first = the one that follows the
 * grid), `targets` the guide lines. Guides win over the grid.
 */
export function snapAxis(positions, targets, tolerance, grid) {
  let best = null;
  for (const p of positions) {
    for (const target of targets) {
      const delta = target - p;
      if (Math.abs(delta) <= tolerance && (!best || Math.abs(delta) < Math.abs(best.delta))) {
        best = { delta, guide: target };
      }
    }
  }
  if (best) return best;
  if (grid > 0) return { delta: Math.round(positions[0] / grid) * grid - positions[0], guide: null };
  return { delta: 0, guide: null };
}

export function guideTargets(template, movingIds) {
  const { widthMm: W, heightMm: H, marginsMm: m } = template.label;
  const xs = [0, W / 2, W, m.left, W - m.right];
  const ys = [0, H / 2, H, m.top, H - m.bottom];
  for (const el of template.elements) {
    if (movingIds.includes(el.id)) continue;
    const b = getBounds(el);
    xs.push(b.x, b.x + b.w / 2, b.x + b.w);
    ys.push(b.y, b.y + b.h / 2, b.y + b.h);
  }
  return { xs, ys };
}

/** New box after dragging `handle` by (dx, dy), with snapping of the moving edges. */
export function resizeBox(box, handle, dx, dy, snapX, snapY, aspectRatio = null) {
  let left = box.x;
  let right = box.x + box.w;
  let top = box.y;
  let bottom = box.y + box.h;
  if (handle.includes('w')) left = Math.min(snapX(left + dx), right - MIN_SIZE_MM);
  if (handle.includes('e')) right = Math.max(snapX(right + dx), left + MIN_SIZE_MM);
  if (handle.includes('n')) top = Math.min(snapY(top + dy), bottom - MIN_SIZE_MM);
  if (handle.includes('s')) bottom = Math.max(snapY(bottom + dy), top + MIN_SIZE_MM);
  if (aspectRatio > 0 && handle.length === 2) {
    const width = right - left;
    const height = bottom - top;
    const useWidth = Math.abs(width - box.w) / box.w >= Math.abs(height - box.h) / box.h;
    const minWidth = Math.max(MIN_SIZE_MM, MIN_SIZE_MM * aspectRatio);
    const nextWidth = useWidth
      ? Math.max(width, minWidth)
      : Math.max(height, minWidth / aspectRatio) * aspectRatio;
    const nextHeight = nextWidth / aspectRatio;
    if (handle.includes('w')) left = right - nextWidth;
    else right = left + nextWidth;
    if (handle.includes('n')) top = bottom - nextHeight;
    else bottom = top + nextHeight;
  }
  return { x: roundMm(left), y: roundMm(top), w: roundMm(right - left), h: roundMm(bottom - top) };
}

export function createEditorCanvas({
  host, store, getPrintProfile, onEditValue, onStatus, onZoomChange, simulationToolbarHost,
}) {
  const svg = svgEl('svg', { class: 'editor-svg' });
  const canvasWrap = h('div', { class: 'editor-canvas-wrap' }, svg);
  const rulerCorner = h('div', { class: 'ruler-corner', 'aria-hidden': 'true' });
  const rulerTopSvg = svgEl('svg', { class: 'ruler-svg ruler-svg-top', 'aria-hidden': 'true' });
  const rulerTop = h('div', { class: 'ruler ruler-top', 'aria-hidden': 'true' }, rulerTopSvg);
  const rulerLeftSvg = svgEl('svg', { class: 'ruler-svg ruler-svg-left', 'aria-hidden': 'true' });
  const rulerLeft = h('div', { class: 'ruler ruler-left', 'aria-hidden': 'true' }, rulerLeftSvg);
  const sim = h('div', { class: 'sim' });
  const editPane = h('div', { class: 'stage-pane stage-edit' }, rulerCorner, rulerTop, rulerLeft, canvasWrap);
  const simPane = h('div', { class: 'stage-pane stage-sim', hidden: true }, sim);
  host.append(editPane, simPane);

  let view = 'edit';
  let splitView = false;
  let zoom = 'fit';
  let scale = 4;
  let drag = null;
  let pan = null;
  let pinch = null;
  let spaceDown = false;
  const activePointers = new Map();
  let guides = [];
  let lastClick = { id: null, time: 0 };
  let applyCalibrationInSim = true;
  let simStageEl = null;
  let simLegendEl = null;
  let simLegendMarginEl = null;
  let simLegendErrorEl = null;
  let simLegendCropEl = null;
  let simControlsEl = null;
  let simCalibCheckbox = null;
  let simCalibTextEl = null;
  let simThresholdTextEl = null;
  let simThresholdEl = null;
  let simThresholdValEl = null;
  let simNotesEl = null;
  let simThrottleTimer = null;
  let clipboardElements = null;
  let pasteCount = 0;
  let warningFocusIds = new Set();
  let warningFocusTimer = null;

  const isCoarse = () => globalThis.matchMedia?.('(pointer: coarse)').matches === true;
  const isCompactViewport = () => globalThis.matchMedia?.('(max-width: 900px)').matches === true;
  const showRulers = () => store.state.settings.showRulers !== false;
  const rulerSize = () => (showRulers() ? (isCompactViewport() ? 16 : 22) : 0);
  const effectiveSplit = () => splitView && view !== 'batch' && (globalThis.matchMedia?.('(min-width: 1440px)').matches ?? true);
  const template = () => store.state.template;
  const dpi = () => template().label.dpi;
  const px = (mm) => mmToPx(mm, dpi());

  function computeScale(widthPx, heightPx, pane = editPane) {
    if (zoom !== 'fit') return zoom;
    const inset = pane === editPane ? rulerSize() : 0;
    const availW = Math.max(40, (pane.clientWidth || host.clientWidth) - 32 - inset);
    const availH = Math.max(40, (pane.clientHeight || host.clientHeight) - 32 - inset);
    const fit = Math.min(availW / widthPx, availH / heightPx);
    return Math.max(0.25, Math.min(fit, 12));
  }

  function applySimLabels() {
    if (!simLegendEl) return;
    simLegendEl.setAttribute('aria-label', t('canvas.simLegendAria'));
    simLegendMarginEl.textContent = t('canvas.simLegendMargin');
    simLegendErrorEl.textContent = t('canvas.simLegendError');
    simLegendCropEl.textContent = t('canvas.simLegendCrop');
    simCalibTextEl.textContent = t('canvas.simCalibCheckbox');
    simThresholdTextEl.textContent = t('canvas.simThreshold');
    simThresholdEl.setAttribute('aria-label', t('canvas.simThresholdAria'));
  }

  // ---- rendering -------------------------------------------------------------

  function drawHints(layer, scene) {
    for (const item of scene.items) {
      if (item.type === 'line' || item.type === 'rect') continue;
      const { x, y, w, h: hh } = item.bounds;
      let message = null;
      let cls = 'hint';
      if (item.code?.isUnreadable) {
        message = t('canvas.codeTooSmall');
        cls = 'hint hint-error';
      } else if (item.code?.error) {
        message = t('canvas.codeError');
        cls = 'hint hint-error';
      } else if (item.value === '') {
        message = item.placeholders.length ? item.placeholders.map((p) => `‹${p}›`).join(' ') : t('canvas.empty');
      }
      if (message) {
        svgEl('rect', { class: cls, x, y, width: w, height: hh, 'stroke-width': 1 / scale }, layer);
        const size = Math.min(12 / scale, hh * 0.8);
        svgEl('text', {
          class: `${cls} hint-text`, x: x + w / 2, y: y + hh / 2 + size * 0.35, 'font-size': size, 'text-anchor': 'middle',
        }, layer).textContent = message;
      }
      if (item.warnings.length) {
        const badge = svgEl('text', { class: 'warn-badge', x: x + w, y: y + 12 / scale, 'font-size': 14 / scale, 'text-anchor': 'end' }, layer);
        badge.textContent = '⚠';
        svgEl('title', {}, badge).textContent = item.warnings.map((key) => getWarningLabel(key)).join(', ');
      }
    }
  }

  function drawMargins(layer) {
    const { widthMm, heightMm, marginsMm: m } = template().label;
    svgEl('rect', {
      class: 'margins', x: px(m.left), y: px(m.top),
      width: Math.max(0, px(widthMm) - px(m.left) - px(m.right)),
      height: Math.max(0, px(heightMm) - px(m.top) - px(m.bottom)),
      'stroke-width': 1 / scale, 'stroke-dasharray': `${4 / scale} ${3 / scale}`,
    }, layer);
  }

  function drawHitAreas(layer) {
    const minStroke = (isCoarse() ? 22 : 10) / scale;
    for (const el of template().elements) {
      const attrs = { 'data-hit': el.id, class: `hit${el.locked ? ' locked' : ''}` };
      if (el.type === 'line') {
        const [first, second] = elementEndpoints(el);
        svgEl('line', {
          ...attrs, x1: px(first.x), y1: px(first.y), x2: px(second.x), y2: px(second.y),
          'stroke-width': Math.max(px(el.strokeWidthMm), minStroke),
        }, layer);
        continue;
      }
      if (el.type === 'ellipse') {
        const cx = px(el.x + el.w / 2);
        const cy = px(el.y + el.h / 2);
        const rotation = el.rotationDeg
          ? `rotate(${el.rotationDeg} ${cx} ${cy})`
          : undefined;
        svgEl('ellipse', {
          ...attrs,
          cx, cy, rx: px(el.w / 2), ry: px(el.h / 2),
          fill: el.fill === 'none' ? 'none' : 'transparent',
          stroke: 'transparent',
          'stroke-width': Math.max(px(el.strokeWidthMm), minStroke),
          style: `fill:${el.fill === 'none' ? 'none' : 'transparent'};stroke:transparent;pointer-events:${el.fill === 'none' ? 'stroke' : 'all'}`,
          transform: rotation,
        }, layer);
        continue;
      }
      const bounds = getBounds(el);
      const box = { x: px(bounds.x), y: px(bounds.y), width: px(bounds.w), height: px(bounds.h) };
      // Frames only react on their border so that elements inside stay clickable.
      if (el.type === 'rect' && el.fill === 'none') {
        svgEl('rect', { ...attrs, ...box, class: `${attrs.class} frame`, 'stroke-width': Math.max(px(el.strokeWidthMm), minStroke) }, layer);
      } else {
        svgEl('rect', { ...attrs, ...box }, layer);
      }
    }
  }

  function drawHandle(layer, x, y, name, cursor) {
    const coarse = isCoarse();
    const size = (coarse ? 14 : 9) / scale;
    const hitSize = (coarse ? 28 : 14) / scale;
    svgEl('rect', {
      class: 'handle', 'data-handle': name, x: x - size / 2, y: y - size / 2, width: size, height: size,
      'stroke-width': 1.2 / scale, style: `cursor:${cursor};pointer-events:none`,
    }, layer);
    svgEl('rect', {
      class: 'handle-hit', 'data-handle': name, x: x - hitSize / 2, y: y - hitSize / 2, width: hitSize, height: hitSize,
      style: `cursor:${cursor}`,
    }, layer);
  }

  function drawSelection(layer) {
    const selected = template().elements.filter((e) => store.state.selectedIds.includes(e.id));
    if (!selected.length) return;
    for (const el of selected) {
      const b = getBounds(el);
      const focusClass = warningFocusIds.has(el.id) ? ' warning-focus' : '';
      if (el.type === 'line') {
        const [first, second] = elementEndpoints(el);
        svgEl('line', {
          class: `selection${el.locked ? ' locked' : ''}${focusClass}`, x1: px(first.x), y1: px(first.y), x2: px(second.x), y2: px(second.y),
          'stroke-width': 1.5 / scale, 'stroke-dasharray': `${4 / scale} ${3 / scale}`,
        }, layer);
      } else {
        svgEl('rect', {
          class: `selection${el.locked ? ' locked' : ''}${focusClass}`, x: px(b.x), y: px(b.y), width: px(b.w), height: px(b.h),
          'stroke-width': 1.5 / scale,
        }, layer);
      }
    }
    if (selected.length > 1) {
      const u = unionBounds(selected);
      svgEl('rect', {
        class: 'selection union', x: px(u.x), y: px(u.y), width: px(u.w), height: px(u.h),
        'stroke-width': 1 / scale, 'stroke-dasharray': `${6 / scale} ${4 / scale}`,
      }, layer);
      return;
    }
    const [el] = selected;
    if (el.locked) return;
    if (el.type === 'line') {
      const [first, second] = elementEndpoints(el);
      drawHandle(layer, px(first.x), px(first.y), 'p1', 'move');
      drawHandle(layer, px(second.x), px(second.y), 'p2', 'move');
      return;
    }
    const bounds = getBounds(el);
    const small = px(bounds.w) * scale < 36 || px(bounds.h) * scale < 36;
    for (const [name, [fx, fy]] of Object.entries(HANDLES)) {
      if (small && name.length === 1) continue;
      drawHandle(layer, px(bounds.x) + fx * px(bounds.w), px(bounds.y) + fy * px(bounds.h), name, `${name}-resize`);
    }
  }

  function drawGuides(layer, scene) {
    for (const g of guides) {
      const attrs = g.axis === 'x'
        ? { x1: px(g.at), x2: px(g.at), y1: -px(PAD_MM), y2: scene.heightPx + px(PAD_MM) }
        : { y1: px(g.at), y2: px(g.at), x1: -px(PAD_MM), x2: scene.widthPx + px(PAD_MM) };
      svgEl('line', { class: 'guide', ...attrs, 'stroke-width': 1 / scale }, layer);
    }
  }

  function updateMarquee(currentDrag, event) {
    const point = toMm(event);
    currentDrag.current = point;
    if (!currentDrag.marqueeRect && Math.hypot(event.clientX - currentDrag.origin.x, event.clientY - currentDrag.origin.y) >= 4) {
      currentDrag.marqueeRect = svgEl('rect', { class: 'marquee' }, svg);
    }
    if (!currentDrag.marqueeRect) return;
    const x = Math.min(currentDrag.start.x, point.x);
    const y = Math.min(currentDrag.start.y, point.y);
    const w = Math.abs(point.x - currentDrag.start.x);
    const h = Math.abs(point.y - currentDrag.start.y);
    currentDrag.marqueeRect.setAttribute('x', px(x));
    currentDrag.marqueeRect.setAttribute('y', px(y));
    currentDrag.marqueeRect.setAttribute('width', px(w));
    currentDrag.marqueeRect.setAttribute('height', px(h));
  }

  function syncRulerVisibility() {
    const visible = showRulers() && (view === 'edit' || effectiveSplit());
    editPane.classList.toggle('has-rulers', visible);
    rulerCorner.hidden = !visible;
    rulerTop.hidden = !visible;
    rulerLeft.hidden = !visible;
    return visible;
  }

  function renderRulers(tpl, scene, pad) {
    if (!syncRulerVisibility()) return;
    const compact = isCompactViewport();
    const size = compact ? 16 : 22;
    const fontSize = compact ? 8 : 9;
    const svgW = (scene.widthPx + 2 * pad) * scale;
    const svgH = (scene.heightPx + 2 * pad) * scale;
    const contentW = Math.max(Math.max(0, editPane.clientWidth - size), Math.ceil(svgW));
    const contentH = Math.max(Math.max(0, editPane.clientHeight - size), Math.ceil(svgH));
    const originX = Math.max(0, (contentW - svgW) / 2) + pad * scale;
    const originY = Math.max(0, (contentH - svgH) / 2) + pad * scale;

    rulerTopSvg.setAttribute('viewBox', `0 0 ${contentW} ${size}`);
    rulerTopSvg.setAttribute('width', contentW);
    rulerTopSvg.setAttribute('height', size);
    rulerTopSvg.replaceChildren();

    const hData = buildRulerTicks(tpl.label.widthMm, tpl.label.dpi, scale, { compact });
    svgEl('rect', { class: 'ruler-span', x: originX, y: 0, width: hData.lengthPx, height: size }, rulerTopSvg);
    svgEl('line', { class: 'ruler-edge', x1: originX, y1: 0, x2: originX, y2: size }, rulerTopSvg);
    svgEl('line', { class: 'ruler-edge', x1: originX + hData.lengthPx, y1: 0, x2: originX + hData.lengthPx, y2: size }, rulerTopSvg);
    for (const tick of hData.ticks) {
      const x = Math.round((originX + tick.px) * 2) / 2;
      const tickH = tick.major ? (compact ? 7 : 10) : (tick.mid ? (compact ? 5 : 7) : (compact ? 3 : 4));
      svgEl('line', {
        class: `ruler-tick${tick.major ? ' major' : ''}`,
        x1: x, y1: size - tickH, x2: x, y2: size,
      }, rulerTopSvg);
      if (tick.label) {
        svgEl('text', {
          class: 'ruler-label',
          x: x + 2, y: compact ? 9 : 11,
          'font-size': fontSize,
        }, rulerTopSvg).textContent = tick.label;
      }
    }

    rulerLeftSvg.setAttribute('viewBox', `0 0 ${size} ${contentH}`);
    rulerLeftSvg.setAttribute('width', size);
    rulerLeftSvg.setAttribute('height', contentH);
    rulerLeftSvg.replaceChildren();

    const vData = buildRulerTicks(tpl.label.heightMm, tpl.label.dpi, scale, { compact });
    svgEl('rect', { class: 'ruler-span', x: 0, y: originY, width: size, height: vData.lengthPx }, rulerLeftSvg);
    svgEl('line', { class: 'ruler-edge', x1: 0, y1: originY, x2: size, y2: originY }, rulerLeftSvg);
    svgEl('line', { class: 'ruler-edge', x1: 0, y1: originY + vData.lengthPx, x2: size, y2: originY + vData.lengthPx }, rulerLeftSvg);
    for (const tick of vData.ticks) {
      const y = Math.round((originY + tick.px) * 2) / 2;
      const tickW = tick.major ? (compact ? 7 : 10) : (tick.mid ? (compact ? 5 : 7) : (compact ? 3 : 4));
      svgEl('line', {
        class: `ruler-tick${tick.major ? ' major' : ''}`,
        x1: size - tickW, y1: y, x2: size, y2: y,
      }, rulerLeftSvg);
      if (tick.label) {
        svgEl('text', {
          class: 'ruler-label',
          x: compact ? 9 : 11, y: y + 2,
          'font-size': fontSize,
          transform: `rotate(-90 ${compact ? 9 : 11} ${y + 2})`,
          'text-anchor': 'end',
        }, rulerLeftSvg).textContent = tick.label;
      }
    }

    rulerCorner.textContent = compact ? '' : 'mm';
  }

  function renderEditor() {
    const tpl = template();
    const data = store.activeData();
    const scene = buildScene(tpl, data, getDefaultServices());
    const pad = px(PAD_MM);
    const width = scene.widthPx + 2 * pad;
    const height = scene.heightPx + 2 * pad;
    syncRulerVisibility();
    scale = computeScale(width, height, editPane);
    svg.setAttribute('viewBox', `${-pad} ${-pad} ${width} ${height}`);
    svg.setAttribute('width', width * scale);
    svg.setAttribute('height', height * scale);
    svg.replaceChildren();

    const radius = px(tpl.label.cornerRadiusMm);
    const content = svgEl('g', { class: 'content' }, svg);
    renderScene(content, scene, tpl.label, radius);
    svgEl('rect', { class: 'die-cut', x: 0, y: 0, width: scene.widthPx, height: scene.heightPx, rx: radius, 'stroke-width': 1 / scale }, svg);
    const overlay = svgEl('g', { class: 'overlay' }, svg);
    drawMargins(overlay);
    drawHints(overlay, scene);
    drawHitAreas(overlay);
    drawSelection(overlay);
    drawGuides(overlay, scene);
    renderRulers(tpl, scene, pad);

    const warnings = scene.warnings.map((key) => {
      const label = getWarningLabel(key);
      return key === 'missingFields' ? `${label}: ${scene.missingFields.join(', ')}` : label;
    });
    onStatus?.(
      `${scene.widthPx} × ${scene.heightPx} px @ ${tpl.label.dpi} dpi`,
      warnings,
      [...new Set(scene.warnings.flatMap((key) => warningElementIds(scene, key)))],
    );
  }

  // ---- 1-bit simulation --------------------------------------------------------

  function renderSimulation() {
    const tpl = template();
    const { label } = tpl;
    const profile = getPrintProfile();
    const direction = profile.printDirection;
    let full;
    let carrierResult = null;
    if (tpl.layout?.mode === 'multiple') {
      carrierResult = calculateLayout(label, tpl.layout);
      if (carrierResult.errors.length) full = renderPrintCanvas(tpl, store.activeData() ?? {}, applyCalibrationInSim ? profile.calibration : null, direction);
      else {
        const page = {
          carrierIndex: 1,
          slots: carrierResult.slots.map((slot) => ({ ...slot, item: { data: store.activeData() ?? {}, copies: 1, label: t('canvas.currentRecord') } })),
        };
        const carrierProfile = { ...profile.calibration };
        full = renderCarrierCanvas(tpl, page, applyCalibrationInSim ? carrierProfile : null, direction);
      }
    } else {
      full = renderPrintCanvas(tpl, store.activeData() ?? {}, applyCalibrationInSim ? profile.calibration : null, direction);
    }
    const canvas = fitToPrinthead(full, direction, profile.printheadPx);
    const scene = full.scene;

    const contentW = mmToPx(
      tpl.layout?.mode === 'multiple' ? tpl.layout.carrierWidthMm : label.widthMm,
      label.dpi,
    );
    const contentH = mmToPx(
      tpl.layout?.mode === 'multiple' ? tpl.layout.carrierHeightMm : label.heightMm,
      label.dpi,
    );
    const cropX = Math.floor((full.width - canvas.width) / 2);
    const cropY = Math.floor((full.height - canvas.height) / 2);
    const m = label.marginsMm;
    const inner = {
      left: mmToPx(m.left, label.dpi), top: mmToPx(m.top, label.dpi),
      right: contentW - mmToPx(m.right, label.dpi), bottom: contentH - mmToPx(m.bottom, label.dpi),
    };

    const overlay = h('canvas', { width: full.width, height: full.height, class: 'sim-overlay' });
    const octx = overlay.getContext('2d');
    const rootStyle = getComputedStyle(document.documentElement);
    const guideColor = rootStyle.getPropertyValue('--lp-label-guide').trim() || '#c8006c';
    const marginFill = rootStyle.getPropertyValue('--lp-sim-margin-fill').trim() || 'rgba(255, 170, 0, 0.22)';
    const errorFill = rootStyle.getPropertyValue('--lp-sim-error-fill').trim() || 'rgba(180, 35, 24, 0.88)';
    const cropFill = rootStyle.getPropertyValue('--lp-sim-crop-fill').trim() || 'rgba(80, 80, 80, 0.55)';
    octx.fillStyle = marginFill;
    if (carrierResult && !carrierResult.errors.length) {
      for (const slot of carrierResult.slots) {
        const sx = mmToPx(slot.x, label.dpi);
        const sy = mmToPx(slot.y, label.dpi);
        const sw = mmToPx(slot.widthMm, label.dpi);
        const sh = mmToPx(slot.heightMm, label.dpi);
        octx.strokeStyle = guideColor;
        octx.setLineDash([5, 3]);
        octx.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);
      }
    } else {
      octx.fillRect(0, 0, contentW, inner.top);
      octx.fillRect(0, inner.bottom, contentW, contentH - inner.bottom);
      octx.fillRect(0, inner.top, inner.left, inner.bottom - inner.top);
      octx.fillRect(inner.right, inner.top, contentW - inner.right, inner.bottom - inner.top);
    }

    const pixels = full.getContext('2d').getImageData(0, 0, contentW, contentH).data;
    let inMargin = 0;
    octx.fillStyle = errorFill;
    for (let y = 0; y < contentH; y += 1) {
      for (let x = 0; x < contentW; x += 1) {
        const inLabelMargin = x < inner.left || x >= inner.right || y < inner.top || y >= inner.bottom;
        let inSlotMargin = inLabelMargin;
        if (carrierResult && !carrierResult.errors.length) {
          inSlotMargin = true;
          for (const slot of carrierResult.slots) {
            const sx = mmToPx(slot.x, label.dpi);
            const sy = mmToPx(slot.y, label.dpi);
            const sw = mmToPx(slot.widthMm, label.dpi);
            const sh = mmToPx(slot.heightMm, label.dpi);
            if (x >= sx && x < sx + sw && y >= sy && y < sy + sh) {
              inSlotMargin = false;
              break;
            }
          }
        }
        if (pixels[(y * contentW + x) * 4] === 0 && (carrierResult && !carrierResult.errors.length ? inSlotMargin : inLabelMargin)) {
          octx.fillRect(x, y, 1, 1);
          inMargin += 1;
        }
      }
    }
    if (!(carrierResult && !carrierResult.errors.length)) {
      octx.strokeStyle = guideColor;
      octx.lineWidth = 1;
      octx.setLineDash([5, 3]);
      octx.beginPath();
      octx.roundRect(0.5, 0.5, contentW - 1, contentH - 1, mmToPx(label.cornerRadiusMm, label.dpi));
      octx.stroke();
    }
    if (cropX || cropY) {
      octx.fillStyle = cropFill;
      if (cropX) {
        octx.fillRect(0, 0, cropX, full.height);
        octx.fillRect(cropX + canvas.width, 0, full.width - cropX - canvas.width, full.height);
      } else {
        octx.fillRect(0, 0, full.width, cropY);
        octx.fillRect(0, cropY + canvas.height, full.width, full.height - cropY - canvas.height);
      }
    }

    const simScale = computeScale(full.width, full.height + 130, simPane);
    if (!effectiveSplit() && view === 'sim') scale = simScale;
    full.className = 'sim-canvas';
    const size = `width:${full.width * simScale}px;height:${full.height * simScale}px`;
    full.style.cssText = size;
    overlay.style.cssText = size;

    const notes = [
      t('canvas.simInfo', { w: canvas.width, h: canvas.height, direction, threshold: tpl.print.threshold }),
      carrierResult && !carrierResult.errors.length
        && t('canvas.simSlotsInfo', { count: carrierResult.slots.length }),
      (full.width !== contentW || full.height !== contentH) && t('canvas.simPadding', { dw: full.width - contentW, dh: full.height - contentH }),
      (cropX || cropY) && t('canvas.simCropWarning', { px: profile.printheadPx }),
      inMargin > 0 && t('canvas.simMarginWarning', { count: inMargin }),
      ...scene.warnings.map((key) => {
        const wLabel = getWarningLabel(key);
        return `⚠ ${wLabel}${key === 'missingFields' ? `: ${scene.missingFields.join(', ')}` : ''}`;
      }),
    ].filter(Boolean);

    if (!simStageEl) {
      simLegendMarginEl = h('span', {}, t('canvas.simLegendMargin'));
      simLegendErrorEl = h('span', {}, t('canvas.simLegendError'));
      simLegendCropEl = h('span', {}, t('canvas.simLegendCrop'));
      simLegendEl = h('div', { class: 'sim-legend', 'aria-label': t('canvas.simLegendAria') },
        h('span', { class: 'legend-item' }, h('span', { class: 'legend-swatch legend-margin' }), simLegendMarginEl),
        h('span', { class: 'legend-item' }, h('span', { class: 'legend-swatch legend-error' }), simLegendErrorEl),
        h('span', { class: 'legend-item' }, h('span', { class: 'legend-swatch legend-crop' }), simLegendCropEl),
      );
      simStageEl = h('div', { class: 'sim-stage' });
      simCalibCheckbox = h('input', {
        type: 'checkbox',
        checked: applyCalibrationInSim,
        dataset: { tooltipKey: 'actions.sim-calibration' },
        onchange: (e) => { applyCalibrationInSim = e.target.checked; renderSimulation(); },
      });
      simCalibTextEl = h('span', {}, t('canvas.simCalibCheckbox'));
      simThresholdTextEl = h('span', {}, t('canvas.simThreshold'));
      simThresholdValEl = h('span', {}, String(tpl.print.threshold));
      simThresholdEl = h('input', {
        type: 'range',
        min: 1,
        max: 254,
        step: 1,
        value: String(tpl.print.threshold),
        name: 'sim-threshold',
        dataset: { tooltipKey: 'fields.sim-threshold' },
        'aria-label': t('canvas.simThresholdAria'),
        oninput: (e) => {
          const value = Number(e.target.value);
          simThresholdValEl.textContent = String(value);
          store.update((nextTpl) => { nextTpl.print.threshold = value; }, { coalesce: 'threshold' });
        },
      });
      simControlsEl = h('div', { class: 'sim-controls' },
        h('label', { class: 'check' }, simCalibCheckbox, simCalibTextEl),
        h('label', { class: 'sim-threshold' }, simThresholdTextEl, simThresholdEl, simThresholdValEl),
      );
      simNotesEl = h('ul', { class: 'sim-notes' });
      sim.replaceChildren(simStageEl, simLegendEl, simNotesEl);
      simulationToolbarHost.replaceChildren(simControlsEl);
    } else {
      applySimLabels();
    }

    simStageEl.style.cssText = size;
    simStageEl.replaceChildren(full, overlay);
    simCalibCheckbox.checked = applyCalibrationInSim;
    simThresholdValEl.textContent = String(tpl.print.threshold);
    if (document.activeElement !== simThresholdEl) {
      simThresholdEl.value = String(tpl.print.threshold);
    }
    simNotesEl.replaceChildren(...notes.map((n) => h('li', {}, n)));
    if (!effectiveSplit()) onStatus?.(t('statusbar.simLabel'), []);
  }

  function scheduleSimulation() {
    if (simThrottleTimer) return;
    simThrottleTimer = setTimeout(() => {
      simThrottleTimer = null;
      if (effectiveSplit() && simPane.clientWidth > 0) renderSimulation();
    }, 80);
  }

  function render() {
    const isSplit = effectiveSplit();
    host.classList.toggle('is-split', isSplit);
    const showEdit = view === 'edit' || isSplit;
    const showSim = view === 'sim' || isSplit;
    editPane.hidden = !showEdit;
    simPane.hidden = !showSim;
    if (host.clientWidth === 0) return;
    if (showEdit && editPane.clientWidth > 0) renderEditor();
    if (showSim && simPane.clientWidth > 0) {
      if (isSplit && store.inTransaction) scheduleSimulation();
      else renderSimulation();
    }
    onZoomChange?.({ scale, isFit: zoom === 'fit' });
  }

  // ---- pointer interaction ----------------------------------------------------

  function toMm(event) {
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return { x: pxToMm(point.x, dpi()), y: pxToMm(point.y, dpi()) };
  }

  svg.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || spaceDown || pinch || activePointers.size >= 2) return;
    event.preventDefault();
    document.activeElement?.blur?.();
    const handle = event.target.dataset?.handle;
    const hitId = event.target.dataset?.hit;
    const start = toMm(event);

    const now = event.timeStamp;
    const doubleClick = Boolean(hitId) && lastClick.id === hitId && now - lastClick.time < 400;
    lastClick = { id: doubleClick ? null : hitId, time: now };

    if (handle) {
      const id = store.state.selectedIds[0];
      drag = { kind: 'resize', handle, id, start };
    } else if (hitId) {
      const tpl = template();
      let ids = store.state.selectedIds;
      const members = event.altKey ? [hitId] : expandGroups(tpl, [hitId]);
      if (event.shiftKey || event.metaKey || event.ctrlKey) {
        ids = ids.includes(hitId) ? ids.filter((i) => !members.includes(i)) : [...ids, ...members];
        store.select(ids);
        if (!ids.includes(hitId)) return;
      } else if (!ids.includes(hitId) || event.altKey) {
        ids = members;
        store.select(ids);
      }
      drag = { kind: 'move', ids: movableIds(template(), store.state.selectedIds), start };
    } else {
      drag = {
        kind: 'marquee',
        start,
        current: start,
        additive: event.shiftKey || event.metaKey || event.ctrlKey,
        initialIds: [...store.state.selectedIds],
      };
      drag.origin = { x: event.clientX, y: event.clientY };
      svg.setPointerCapture(event.pointerId);
      return;
    }
    drag.origin = { x: event.clientX, y: event.clientY };
    drag.editId = doubleClick ? hitId : null;
    svg.setPointerCapture(event.pointerId);
  });

  svg.addEventListener('pointermove', (event) => {
    if (!drag) return;
    if (drag.kind === 'marquee') {
      updateMarquee(drag, event);
      return;
    }
    if (!store.inTransaction) {
      if (Math.hypot(event.clientX - drag.origin.x, event.clientY - drag.origin.y) < 3) return;
      if (drag.kind === 'move' && !drag.ids.length) return;
      store.beginTransaction();
      drag.base = structuredClone(template());
    }
    const point = toMm(event);
    const dx = point.x - drag.start.x;
    const dy = point.y - drag.start.y;
    const { gridMm, smartGuides } = store.state.settings;
    const free = event.altKey && drag.kind !== 'move';
    const grid = free ? 0 : gridMm;
    const tolerance = smartGuides && !free ? pxToMm(6 / scale, dpi()) : -1;
    const ids = drag.kind === 'move' ? drag.ids : [drag.id];
    const targets = guideTargets(drag.base, ids);
    const found = [];
    const snap = (axis, positions) => {
      const result = snapAxis(positions, axis === 'x' ? targets.xs : targets.ys, tolerance, grid);
      if (result.guide !== null) found.push({ axis, at: result.guide });
      return result.delta;
    };

    let apply;
    if (drag.kind === 'move') {
      const b = unionBounds(drag.base.elements.filter((e) => ids.includes(e.id)));
      const mx = dx + snap('x', [b.x + dx, b.x + dx + b.w / 2, b.x + dx + b.w]);
      const my = dy + snap('y', [b.y + dy, b.y + dy + b.h / 2, b.y + dy + b.h]);
      apply = (tpl) => tpl.elements.filter((e) => ids.includes(e.id)).forEach((e) => translateElement(e, mx, my));
    } else {
      const el = drag.base.elements.find((e) => e.id === drag.id);
      if (!el) return;
      const snapX = (v) => roundMm(v + snap('x', [v]));
      const snapY = (v) => roundMm(v + snap('y', [v]));
      let patch;
      if (drag.handle === 'p1' || drag.handle === 'p2') {
        const n = drag.handle === 'p1' ? '1' : '2';
        const points = elementEndpoints(el);
        const pt = points[n === '1' ? 0 : 1];
        const other = points[n === '1' ? 1 : 0];
        let x = snapX(pt.x + dx);
        let y = snapY(pt.y + dy);
        if (event.shiftKey) {
          if (Math.abs(x - other.x) > Math.abs(y - other.y)) y = other.y;
          else x = other.x;
        }
        const center = elementCenter(el);
        const rawPoint = rotatePoint(x, y, center.x, center.y, -(el.rotationDeg ?? 0));
        patch = { [`x${n}`]: roundMm(rawPoint.x), [`y${n}`]: roundMm(rawPoint.y) };
      } else {
        const bounds = getBounds(el);
        const aspectRatio = el.type === 'qr' && event.shiftKey ? 1 : null;
        const resized = resizeBox(bounds, drag.handle, dx, dy, snapX, snapY, aspectRatio);
        patch = elementBoxFromBounds(el, resized);
      }
      apply = (tpl) => Object.assign(tpl.elements.find((e) => e.id === drag.id), patch);
    }
    guides = found;
    store.preview(apply);
  });

  const finishDrag = (cancel, event) => {
    if (!drag) return;
    const currentDrag = drag;
    if (currentDrag.kind === 'marquee' && event && !cancel) updateMarquee(currentDrag, event);
    drag = null;
    guides = [];
    if (currentDrag.kind === 'marquee') {
      currentDrag.marqueeRect?.remove();
      if (!cancel) {
        const moved = Math.hypot(
          currentDrag.origin.x - (event?.clientX ?? currentDrag.origin.x),
          currentDrag.origin.y - (event?.clientY ?? currentDrag.origin.y),
        ) >= 4;
        if (moved) {
          const ids = elementsIntersectingBounds(template(), {
            x: currentDrag.start.x,
            y: currentDrag.start.y,
            w: currentDrag.current.x - currentDrag.start.x,
            h: currentDrag.current.y - currentDrag.start.y,
          });
          store.select(currentDrag.additive ? [...new Set([...currentDrag.initialIds, ...ids])] : ids);
        } else if (!currentDrag.additive) {
          store.select([]);
        }
      }
      render();
      return;
    }
    const { editId } = currentDrag;
    if (store.inTransaction) {
      lastClick = { id: null, time: 0 };
      store.endTransaction({ cancel });
      return;
    }
    render();
    const el = !cancel && template().elements.find((e) => e.id === editId);
    if (el && typeof el.value === 'string') {
      store.select([el.id]);
      onEditValue();
    }
  };
  svg.addEventListener('pointerup', (event) => finishDrag(false, event));
  svg.addEventListener('pointercancel', () => finishDrag(true));

  // ---- touch pinch-to-zoom, desktop wheel zoom & panning ----------------------

  function pinchMetrics() {
    const [p1, p2] = [...activePointers.values()];
    const rect = editPane.getBoundingClientRect();
    return {
      dist: Math.max(1, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
      midX: (p1.x + p2.x) / 2 - rect.left,
      midY: (p1.y + p2.y) / 2 - rect.top,
    };
  }

  editPane.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') {
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (activePointers.size === 2) {
        finishDrag(true);
        const m = pinchMetrics();
        pinch = {
          dist: m.dist,
          scale,
          midX: m.midX,
          midY: m.midY,
          scrollLeft: editPane.scrollLeft,
          scrollTop: editPane.scrollTop,
        };
      }
      return;
    }
    if (event.button === 1 || (event.button === 0 && spaceDown)) {
      event.preventDefault();
      pan = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        scrollLeft: editPane.scrollLeft,
        scrollTop: editPane.scrollTop,
      };
      editPane.classList.add('is-panning');
      editPane.setPointerCapture(event.pointerId);
    }
  }, true);

  editPane.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' && activePointers.has(event.pointerId)) {
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pinch && activePointers.size >= 2) {
        event.preventDefault();
        const m = pinchMetrics();
        const nextScale = Math.max(0.25, Math.min(12, pinch.scale * (m.dist / pinch.dist)));
        const ratio = nextScale / pinch.scale;
        zoom = nextScale;
        render();
        editPane.scrollLeft = (pinch.scrollLeft + pinch.midX) * ratio - m.midX;
        editPane.scrollTop = (pinch.scrollTop + pinch.midY) * ratio - m.midY;
      }
      return;
    }
    if (pan && pan.pointerId === event.pointerId) {
      event.preventDefault();
      editPane.scrollLeft = pan.scrollLeft - (event.clientX - pan.startX);
      editPane.scrollTop = pan.scrollTop - (event.clientY - pan.startY);
    }
  });

  function clearPanePointer(event) {
    if (event.pointerType === 'touch') {
      activePointers.delete(event.pointerId);
      if (activePointers.size < 2) pinch = null;
    }
    if (pan && pan.pointerId === event.pointerId) {
      pan = null;
      editPane.classList.remove('is-panning');
    }
  }
  editPane.addEventListener('pointerup', clearPanePointer);
  editPane.addEventListener('pointercancel', clearPanePointer);

  editPane.addEventListener('wheel', (event) => {
    if (!(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    const rect = editPane.getBoundingClientRect();
    const cx = event.clientX - rect.left;
    const cy = event.clientY - rect.top;
    const oldScale = scale;
    const factor = event.deltaY < 0 ? 1.1 : 1 / 1.1;
    const nextScale = Math.max(0.25, Math.min(12, oldScale * factor));
    if (nextScale === oldScale) return;
    const contentX = editPane.scrollLeft + cx;
    const contentY = editPane.scrollTop + cy;
    zoom = nextScale;
    render();
    const ratio = nextScale / oldScale;
    editPane.scrollLeft = contentX * ratio - cx;
    editPane.scrollTop = contentY * ratio - cy;
  }, { passive: false });

  // ---- commands ---------------------------------------------------------------

  const selection = () => store.state.selectedIds;
  const commands = {
    copy() {
      if (!selection().length) return false;
      clipboardElements = copyElements(template(), selection());
      pasteCount = 0;
      return true;
    },
    paste() {
      if (!clipboardElements?.length) return [];
      pasteCount += 1;
      let ids = [];
      store.update((tpl) => { ids = pasteElements(tpl, clipboardElements, 2 * pasteCount); });
      if (ids.length) store.select(ids);
      return ids;
    },
    duplicate() {
      if (!selection().length) return;
      let ids;
      store.update((tpl) => { ids = duplicateElements(tpl, selection()); });
      store.select(ids);
    },
    remove() {
      if (selection().length) store.update((tpl) => deleteElements(tpl, selection()));
    },
    group() {
      if (selection().length > 1) store.update((tpl) => groupElements(tpl, selection()));
    },
    ungroup() {
      if (selection().length) store.update((tpl) => ungroupElements(tpl, selection()));
    },
  };

  window.addEventListener('keydown', (event) => {
    const inField = isTextInput(event.target) || event.target.tagName === 'SELECT';
    const mod = event.metaKey || event.ctrlKey;
    const key = event.key.toLowerCase();
    const editorAvailable = view === 'edit' || effectiveSplit();
    if (mod && (key === 'c' || key === 'v') && !inField) {
      if (!document.querySelector('dialog[open]') && editorAvailable) {
        event.preventDefault();
        if (key === 'c') commands.copy();
        else commands.paste();
      }
      return;
    }
    if (document.querySelector('dialog[open]')) return;
    if (event.code === 'Space' && !inField && (view === 'edit' || effectiveSplit())) {
      spaceDown = true;
      return;
    }
    if ((view !== 'edit' && !effectiveSplit()) || inField) return;
    const arrows = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
    if (arrows[key] && !mod && selection().length) {
      event.preventDefault();
      const step = event.shiftKey ? 1 : 0.1;
      store.update((tpl) => nudge(tpl, selection(), arrows[key][0] * step, arrows[key][1] * step));
    } else if (key === 'delete' || key === 'backspace') {
      event.preventDefault();
      commands.remove();
    } else if (key === 'escape') {
      if (drag) finishDrag(true);
      else store.select([]);
    } else if (mod && key === 'd') {
      event.preventDefault();
      commands.duplicate();
    } else if (mod && key === 'g') {
      event.preventDefault();
      if (event.shiftKey) commands.ungroup();
      else commands.group();
    } else if (mod && key === 'a') {
      event.preventDefault();
      store.select(template().elements.map((e) => e.id));
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') spaceDown = false;
  });
  window.addEventListener('blur', () => {
    spaceDown = false;
    activePointers.clear();
    pinch = null;
    if (pan) {
      pan = null;
      editPane.classList.remove('is-panning');
    }
  });

  new ResizeObserver(() => { if (!drag && !pinch) render(); }).observe(host);
  onSvgRasterReady(() => { if (!drag && !pinch) render(); });

  return {
    render,
    refreshLocale() {
      applySimLabels();
      render();
    },
    commands,
    focusElements(ids) {
      const available = new Set(template().elements.map((el) => el.id));
      const validIds = [...new Set(ids)].filter((id) => available.has(id));
      if (!validIds.length) return false;
      clearTimeout(warningFocusTimer);
      warningFocusIds = new Set(validIds);
      store.select(validIds);
      render();
      warningFocusTimer = setTimeout(() => {
        warningFocusTimer = null;
        warningFocusIds.clear();
        render();
      }, 1400);
      return true;
    },
    setView(next) {
      view = next;
      render();
    },
    setSplitView(enabled) {
      splitView = Boolean(enabled);
      render();
    },
    setZoom(next) {
      zoom = next === 'fit' ? 'fit' : Math.max(0.25, Math.min(12, Number(next) || 1));
      render();
    },
    zoomBy(factor) {
      zoom = Math.max(0.25, Math.min(12, scale * factor));
      render();
    },
    zoomFit() {
      zoom = 'fit';
      render();
    },
    getScale: () => scale,
    isFit: () => zoom === 'fit',
  };
}
