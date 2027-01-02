/**
 * Turns template + record into pixel primitives. SVG preview and print canvas both
 * draw exactly this, so geometry, line breaks and module sizes cannot diverge.
 */
import { mmToPx } from '../model/units.js';
import { elementCenter, getElementBounds, rotatePoint } from '../model/geometry.js';
import { resolveValue, findPlaceholders } from '../data/merge.js';
import { createCanvasMeasurer, layoutText } from './textLayout.js';
import { layoutCode } from './barcodeLayout.js';
import { strokePattern } from './strokes.js';
import { getCachedSvgRaster, getSvgRasterError, svgDataUrl, svgRasterSize } from './svgRaster.js';
import { t } from '../i18n/index.js';

let defaultServices;
export function getDefaultServices() {
  defaultServices ??= { measurer: createCanvasMeasurer(), qrcodeLib: globalThis.qrcode };
  return defaultServices;
}

/** Stroke path rectangle for the given strokeAlign (px, not yet snapped). */
export function rectGeometry(el, dpi) {
  const x = mmToPx(el.x, dpi);
  const y = mmToPx(el.y, dpi);
  const w = mmToPx(el.w, dpi);
  const h = mmToPx(el.h, dpi);
  const sw = el.strokeWidthMm > 0 ? Math.max(1, mmToPx(el.strokeWidthMm, dpi)) : 0;
  const r = Math.min(mmToPx(el.cornerRadiusMm ?? 0, dpi), Math.min(w, h) / 2);
  if (el.strokeAlign === 'inside') {
    return { x: x + sw / 2, y: y + sw / 2, w: Math.max(0, w - sw), h: Math.max(0, h - sw), r: Math.max(0, r - sw / 2), sw };
  }
  if (el.strokeAlign === 'outside') {
    return { x: x - sw / 2, y: y - sw / 2, w: w + sw, h: h + sw, r: r > 0 ? r + sw / 2 : 0, sw };
  }
  return { x, y, w, h, r, sw };
}

/**
 * Outer and inner outline of the stroke ring, aligned to whole pixels so straight
 * edges stay crisp after binarisation.
 */
export function rectOutline(el, dpi) {
  const g = rectGeometry(el, dpi);
  const { sw } = g;
  const half = Math.floor(sw / 2);
  // For "center" with odd widths the extra pixel goes inwards.
  const left = el.strokeAlign === 'center' ? g.x - half : g.x - sw / 2;
  const top = el.strokeAlign === 'center' ? g.y - half : g.y - sw / 2;
  const width = g.w + sw;
  const height = g.h + sw;
  const outerR = g.r > 0 ? g.r + sw / 2 : 0;
  const outer = { x: left, y: top, w: width, h: height, r: Math.min(outerR, width / 2, height / 2) };
  const inner = width - 2 * sw > 0 && height - 2 * sw > 0
    ? { x: left + sw, y: top + sw, w: width - 2 * sw, h: height - 2 * sw, r: Math.max(0, outer.r - sw) }
    : null;
  return { outer, inner, sw };
}

export function lineGeometry(el, dpi) {
  const x1 = mmToPx(el.x1, dpi);
  const y1 = mmToPx(el.y1, dpi);
  const x2 = mmToPx(el.x2, dpi);
  const y2 = mmToPx(el.y2, dpi);
  const width = Math.max(1, mmToPx(el.strokeWidthMm, dpi));
  const pattern = strokePattern(el.lineStyle);
  const half = Math.floor(width / 2);
  let rect = null;
  if (pattern.dashArray.length === 0 && y1 === y2) rect = { x: Math.min(x1, x2), y: y1 - half, w: Math.abs(x2 - x1), h: width };
  else if (pattern.dashArray.length === 0 && x1 === x2) rect = { x: x1 - half, y: Math.min(y1, y2), w: width, h: Math.abs(y2 - y1) };
  return { x1, y1, x2, y2, width, rect, ...pattern };
}

const boxPx = (el, dpi) => ({ x: mmToPx(el.x, dpi), y: mmToPx(el.y, dpi), w: mmToPx(el.w, dpi), h: mmToPx(el.h, dpi) });

export function buildElement(el, record, dpi, services, context, labelBounds) {
  const item = { id: el.id, type: el.type, el, warnings: [], missing: [], placeholders: [] };
  const center = elementCenter(el);
  const bounds = getElementBounds(el);
  item.rotationDeg = el.rotationDeg ?? 0;
  item.rotationCenter = { x: mmToPx(center.x, dpi), y: mmToPx(center.y, dpi) };
  item.bounds = {
    x: mmToPx(bounds.x, dpi), y: mmToPx(bounds.y, dpi),
    w: mmToPx(bounds.w, dpi), h: mmToPx(bounds.h, dpi),
  };
  let value = '';
  if (typeof el.value === 'string') {
    const resolved = resolveValue(el.value, record, context);
    value = resolved.text;
    item.missing = resolved.missing;
    item.placeholders = findPlaceholders(el.value);
    item.value = value;
    if (item.missing.length) item.warnings.push('missingFields');
  }

  switch (el.type) {
    case 'text': {
      item.box = boxPx(el, dpi);
      item.text = layoutText({ ...el, value, box: item.box, dpi }, services.measurer);
      item.text.fill = el.textColor === 'white' ? '#ffffff' : '#000000';
      if (el.background === 'black' || el.background === 'white') {
        const padding = mmToPx(el.paddingMm ?? 0.5, dpi);
        const corners = [
          [0, 0],
          [labelBounds.widthPx, 0],
          [0, labelBounds.heightPx],
          [labelBounds.widthPx, labelBounds.heightPx],
        ].map(([cx, cy]) => rotatePoint(cx, cy, item.rotationCenter.x, item.rotationCenter.y, -item.rotationDeg));
        const minX = Math.min(...corners.map((p) => p.x));
        const maxX = Math.max(...corners.map((p) => p.x));
        const minY = Math.min(...corners.map((p) => p.y));
        const maxY = Math.max(...corners.map((p) => p.y));
        const x = Math.max(minX, item.box.x - padding);
        const y = Math.max(minY, item.box.y - padding);
        const right = Math.min(maxX, item.box.x + item.box.w + padding);
        const bottom = Math.min(maxY, item.box.y + item.box.h + padding);
        item.textBackground = {
          x, y,
          w: Math.max(0, right - x),
          h: Math.max(0, bottom - y),
          color: el.background === 'white' ? '#ffffff' : '#000000',
        };
      }
      if (item.text.hasOverflow) item.warnings.push('overflow');
      break;
    }
    case 'rect': {
      item.box = boxPx(el, dpi);
      Object.assign(item, rectOutline(el, dpi));
      item.fill = el.fill;
      item.strokeColor = el.strokeColor === 'white' ? '#ffffff' : '#000000';
      item.lineStyle = el.lineStyle ?? 'solid';
      item.strokePath = rectGeometry(el, dpi);
      item.fillShape = {
        ...item.box,
        r: Math.min(mmToPx(el.cornerRadiusMm ?? 0, dpi), item.box.w / 2, item.box.h / 2),
      };
      break;
    }
    case 'ellipse': {
      item.box = boxPx(el, dpi);
      const stroke = rectGeometry({ ...el, cornerRadiusMm: 0 }, dpi);
      item.ellipse = {
        cx: stroke.x + stroke.w / 2,
        cy: stroke.y + stroke.h / 2,
        rx: stroke.w / 2,
        ry: stroke.h / 2,
        sw: stroke.sw,
      };
      item.fill = el.fill;
      item.strokeColor = el.strokeColor === 'white' ? '#ffffff' : '#000000';
      item.lineStyle = el.lineStyle ?? 'solid';
      break;
    }
    case 'line':
      item.line = {
        ...lineGeometry(el, dpi),
        color: el.strokeColor === 'white' ? '#ffffff' : '#000000',
      };
      break;
    case 'qr':
    case 'barcode': {
      item.box = boxPx(el, dpi);
      const code = layoutCode(el, value, item.box, dpi, services.qrcodeLib);
      item.code = code;
      if (code.text) {
        item.text = layoutText({
          value: code.text.value, box: code.text.box, dpi, fontSizePt: code.text.fontSizePt,
          fontFamily: 'Arial, Helvetica, sans-serif', align: 'center', verticalAlign: 'middle',
          lineHeight: code.text.lineHeight, overflow: 'shrink',
        }, services.measurer);
      }
      if (code.isUnreadable) item.warnings.push('quietZone');
      if (code.error) item.warnings.push('encodeError');
      break;
    }
    case 'svg': {
      item.box = boxPx(el, dpi);
      const size = svgRasterSize(el.w, el.h, dpi);
      const rasterSpec = {
        svgData: el.svgData,
        width: size.width,
        height: size.height,
        threshold: el.threshold ?? 128,
        invert: Boolean(el.invert),
      };
      const raster = getCachedSvgRaster(rasterSpec, services.svgRasterizer);
      const error = raster ? null : getSvgRasterError(rasterSpec);
      if (error) item.warnings.push('svgError');
      item.svg = {
        ...rasterSpec,
        background: el.background,
        raster,
        error,
        fallbackHref: svgDataUrl(el.svgData),
      };
      break;
    }
    default:
      break;
  }
  return item;
}

export function buildScene(template, record, services = getDefaultServices(), context) {
  const { dpi } = template.label;
  const labelBounds = {
    widthPx: mmToPx(template.label.widthMm, dpi),
    heightPx: mmToPx(template.label.heightMm, dpi),
  };
  const items = template.elements.map((el) => buildElement(el, record ?? {}, dpi, services, context, labelBounds));
  return {
    ...labelBounds,
    widthPx: labelBounds.widthPx,
    heightPx: labelBounds.heightPx,
    items,
    warnings: [...new Set(items.flatMap((i) => i.warnings))],
    missingFields: [...new Set(items.flatMap((i) => i.missing))],
  };
}

export function warningElementIds(scene, warningKey) {
  const missing = warningKey === 'missingFields' ? new Set(scene.missingFields) : null;
  return scene.items
    .filter((item) => item.warnings.includes(warningKey)
      && (!missing || item.missing.some((field) => missing.has(field))))
    .map((item) => item.id);
}

export const WARNING_KEYS = Object.freeze(['overflow', 'missingFields', 'quietZone', 'encodeError', 'svgError']);

export function getWarningLabel(key, locale) {
  return t(`warnings.${key}`, undefined, locale);
}

export const WARNING_LABELS = new Proxy({}, {
  get(_, prop) {
    if (typeof prop === 'string' && WARNING_KEYS.includes(prop)) return t(`warnings.${prop}`);
    return undefined;
  },
  ownKeys() {
    return [...WARNING_KEYS];
  },
  getOwnPropertyDescriptor(_, prop) {
    if (typeof prop === 'string' && WARNING_KEYS.includes(prop)) {
      return { configurable: true, enumerable: true, value: t(`warnings.${prop}`) };
    }
    return undefined;
  },
});
