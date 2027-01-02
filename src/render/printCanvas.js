/** Print canvas: calibration, drawing of the shared scene and 1-bit binarisation. */
import { getPrintSize, mmToPx } from '../model/units.js';
import { buildScene } from './scene.js';
import { buildFont } from './textLayout.js';
import { strokePattern } from './strokes.js';

export const DEFAULT_CALIBRATION = { offsetXMm: 0, offsetYMm: 0, rotationDeg: 0, scaleX: 1, scaleY: 1 };

const createDomCanvas = (width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

export function binarizePixels(data, threshold) {
  // Integer weights: with floats a neutral grey 128 yields 127.999… and would turn black.
  const limit = threshold * 1000;
  for (let i = 0; i < data.length; i += 4) {
    const v = 299 * data[i] + 587 * data[i + 1] + 114 * data[i + 2] < limit ? 0 : 255;
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  return data;
}

export function binarizeCanvas(canvas, threshold) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  binarizePixels(image.data, threshold);
  ctx.putImageData(image, 0, 0);
}

export function applyCalibration(ctx, calibration, dpi, width, height) {
  const c = { ...DEFAULT_CALIBRATION, ...calibration };
  const dx = mmToPx(c.offsetXMm, dpi);
  const dy = mmToPx(c.offsetYMm, dpi);
  if (c.rotationDeg === 0 && c.scaleX === 1 && c.scaleY === 1) {
    // Integer translation only, so module edges stay on the pixel grid.
    ctx.translate(dx, dy);
    return;
  }
  ctx.translate(width / 2 + dx, height / 2 + dy);
  ctx.rotate((c.rotationDeg * Math.PI) / 180);
  ctx.scale(c.scaleX, c.scaleY);
  ctx.translate(-width / 2, -height / 2);
}

function roundRectPath(ctx, { x, y, w, h, r }) {
  if (r <= 0) {
    ctx.rect(x, y, w, h);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawText(ctx, text) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(text.clip.x, text.clip.y, text.clip.w, text.clip.h);
  ctx.clip();
  ctx.font = buildFont(text.fontWeight, text.fontSizePx, text.fontFamily, text.fontStyle);
  if ('textRendering' in ctx) ctx.textRendering = 'geometricPrecision';
  const supportsLetterSpacing = 'letterSpacing' in ctx;
  if (supportsLetterSpacing) ctx.letterSpacing = `${text.letterSpacingPx}px`;
  ctx.textAlign = text.letterSpacingPx > 0 && !supportsLetterSpacing ? 'left' : text.align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = text.fill ?? '#000000';
  for (const line of text.lines) {
    if (text.letterSpacingPx > 0 && !supportsLetterSpacing) {
      let x = line.startX;
      for (const glyph of (typeof Intl.Segmenter === 'function'
        ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(line.text)].map(({ segment }) => segment)
        : Array.from(line.text))) {
        ctx.fillText(glyph, x, line.y);
        x += ctx.measureText(glyph).width + text.letterSpacingPx;
      }
    } else {
      ctx.fillText(line.text, line.x, line.y);
    }
    if (text.underline && line.width > 0) {
      ctx.strokeStyle = text.fill ?? '#000000';
      ctx.lineWidth = Math.max(1, text.fontSizePx / 16);
      ctx.beginPath();
      ctx.moveTo(line.startX, line.y + Math.max(1, text.fontSizePx * 0.08));
      ctx.lineTo(line.startX + line.width, line.y + Math.max(1, text.fontSizePx * 0.08));
      ctx.stroke();
    }
  }
  if (supportsLetterSpacing) ctx.letterSpacing = '0px';
  ctx.restore();
}

function drawRect(ctx, item) {
  const { outer, inner, sw, fill } = item;
  const strokeColor = item.strokeColor ?? '#000000';
  const fillColor = fill === 'black' ? '#000000' : fill === 'white' ? '#ffffff' : null;
  if (item.lineStyle !== 'solid') {
    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.beginPath();
      roundRectPath(ctx, item.fillShape);
      ctx.fill();
    }
    if (item.strokePath.sw > 0) {
      const pattern = strokePattern(item.lineStyle);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = item.strokePath.sw;
      ctx.lineCap = pattern.lineCap;
      ctx.setLineDash(pattern.dashArray);
      ctx.beginPath();
      roundRectPath(ctx, item.strokePath);
      ctx.stroke();
    }
    return;
  }
  if (fillColor && sw > 0 && fillColor === strokeColor) {
    ctx.fillStyle = fillColor;
    ctx.beginPath();
    roundRectPath(ctx, outer);
    ctx.fill();
    return;
  }
  if (fillColor && (sw === 0 || inner)) {
    ctx.fillStyle = fillColor;
    ctx.beginPath();
    roundRectPath(ctx, sw > 0 ? inner : outer);
    ctx.fill();
  }
  if (sw > 0) {
    ctx.fillStyle = strokeColor;
    ctx.beginPath();
    roundRectPath(ctx, outer);
    if (inner) roundRectPath(ctx, inner);
    ctx.fill('evenodd');
  }
}

function drawLine(ctx, line) {
  const color = line.color ?? '#000000';
  if (line.rect) {
    ctx.fillStyle = color;
    ctx.fillRect(line.rect.x, line.rect.y, line.rect.w, line.rect.h);
    return;
  }
  ctx.lineCap = line.lineCap;
  ctx.setLineDash(line.dashArray);
  ctx.strokeStyle = color;
  ctx.lineWidth = line.width;
  ctx.beginPath();
  ctx.moveTo(line.x1, line.y1);
  ctx.lineTo(line.x2, line.y2);
  ctx.stroke();
}

function drawEllipse(ctx, item) {
  const { x, y, w, h } = item.box;
  if (item.fill !== 'none') {
    ctx.fillStyle = item.fill === 'black' ? '#000000' : '#ffffff';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (item.ellipse.sw > 0) {
    const { cx, cy, rx, ry, sw } = item.ellipse;
    const pattern = strokePattern(item.lineStyle);
    ctx.strokeStyle = item.strokeColor ?? '#000000';
    ctx.lineWidth = sw;
    ctx.lineCap = pattern.lineCap;
    ctx.setLineDash(pattern.dashArray);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawCode(ctx, item) {
  const { code, text } = item;
  if (code.background) {
    const b = code.background;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#000000';
    for (const r of code.rects) ctx.fillRect(r.x, r.y, r.w, r.h);
  }
  if (text) drawText(ctx, text);
}

function drawSvg(ctx, item) {
  const { x, y, w, h } = item.box;
  const bg = item.svg?.background;
  if (bg === 'white' || bg === 'black') {
    ctx.fillStyle = bg === 'white' ? '#ffffff' : '#000000';
    ctx.fillRect(x, y, w, h);
  }
  const raster = item.svg?.raster;
  if (raster?.canvas) {
    ctx.drawImage(raster.canvas, x, y, w, h);
  }
}

export function drawScene(ctx, scene) {
  for (const item of scene.items) {
    ctx.save();
    if (item.rotationDeg) {
      ctx.translate(item.rotationCenter.x, item.rotationCenter.y);
      ctx.rotate((item.rotationDeg * Math.PI) / 180);
      ctx.translate(-item.rotationCenter.x, -item.rotationCenter.y);
    }
    if (item.type === 'text') {
      if (item.textBackground) {
        const b = item.textBackground;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
      }
      drawText(ctx, item.text);
    } else if (item.type === 'rect') drawRect(ctx, item);
    else if (item.type === 'ellipse') drawEllipse(ctx, item);
    else if (item.type === 'line') drawLine(ctx, item.line);
    else if (item.type === 'svg') drawSvg(ctx, item);
    else drawCode(ctx, item);
    ctx.restore();
  }
}

function prepare(width, height, calibration, dpi, contentWidth, contentHeight, createCanvas) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  applyCalibration(ctx, calibration, dpi, contentWidth, contentHeight);
  return { canvas, ctx };
}

/**
 * @returns HTMLCanvasElement padded along the print head axis; `canvas.scene` carries warnings.
 */
export function renderPrintCanvas(template, record, calibration, printDirection = 'top', options = {}) {
  const { binarize = true, services, createCanvas = createDomCanvas, context } = options;
  const { width, height, contentWidth, contentHeight } = getPrintSize(template.label, printDirection);
  const { canvas, ctx } = prepare(width, height, calibration, template.label.dpi, contentWidth, contentHeight, createCanvas);
  const scene = buildScene(template, record, services, context);
  drawScene(ctx, scene);
  ctx.restore();
  if (binarize) binarizeCanvas(canvas, template.print.threshold);
  canvas.scene = scene;
  return canvas;
}

export function renderCarrierCanvas(template, page, calibration, printDirection = 'top', options = {}) {
  const { binarize = true, services, createCanvas = createDomCanvas, guides = false, context } = options;
  const layout = template.layout;
  const carrier = {
    widthMm: layout?.carrierWidthMm ?? template.label.widthMm,
    heightMm: layout?.carrierHeightMm ?? template.label.heightMm,
    dpi: template.label.dpi,
  };
  const { width, height, contentWidth, contentHeight } = getPrintSize(carrier, printDirection);
  const { canvas, ctx } = prepare(width, height, calibration, carrier.dpi, contentWidth, contentHeight, createCanvas);

  for (const slot of page.slots) {
    if (!slot.item) continue;
    const labelWidth = mmToPx(template.label.widthMm, carrier.dpi);
    const labelHeight = mmToPx(template.label.heightMm, carrier.dpi);
    const labelCanvas = createCanvas(labelWidth, labelHeight);
    const labelCtx = labelCanvas.getContext('2d', { willReadFrequently: true });
    labelCtx.imageSmoothingEnabled = false;
    labelCtx.fillStyle = '#ffffff';
    labelCtx.fillRect(0, 0, labelWidth, labelHeight);
    const scene = buildScene(template, slot.item.data, services, slot.item.context ?? context);
    drawScene(labelCtx, scene);
    if (binarize) binarizeCanvas(labelCanvas, template.print.threshold);

    const x = mmToPx(slot.x, carrier.dpi);
    const y = mmToPx(slot.y, carrier.dpi);
    if (layout.rotationDeg === 90) {
      const rotated = createCanvas(labelHeight, labelWidth);
      const rotatedCtx = rotated.getContext('2d', { willReadFrequently: true });
      rotatedCtx.imageSmoothingEnabled = false;
      rotatedCtx.translate(labelHeight, 0);
      rotatedCtx.rotate(Math.PI / 2);
      rotatedCtx.drawImage(labelCanvas, 0, 0);
      ctx.drawImage(rotated, x, y);
    } else {
      ctx.drawImage(labelCanvas, x, y);
    }
  }

  if (guides) {
    ctx.save();
    ctx.strokeStyle = '#808080';
    ctx.setLineDash([2, 2]);
    ctx.lineWidth = 1;
    for (const slot of page.slots) {
      const x = mmToPx(slot.x, carrier.dpi);
      const y = mmToPx(slot.y, carrier.dpi);
      ctx.strokeRect(x + 0.5, y + 0.5, mmToPx(slot.widthMm, carrier.dpi) - 1, mmToPx(slot.heightMm, carrier.dpi) - 1);
    }
    ctx.restore();
  }

  ctx.restore();
  if (binarize) binarizeCanvas(canvas, template.print.threshold);
  const firstItem = page.slots.find((slot) => slot.item)?.item;
  canvas.scene = buildScene(template, firstItem?.data ?? {}, services, firstItem?.context ?? context);
  return canvas;
}

/**
 * Test pattern with label outline, crosshair, 1 mm edge marks and 0/5/10 mm scales.
 */
export function renderCalibrationCanvas(label, calibration, printDirection = 'top', options = {}) {
  const { createCanvas = createDomCanvas } = options;
  const { dpi } = label;
  const { width, height, contentWidth: W, contentHeight: H } = getPrintSize(label, printDirection);
  const { canvas, ctx } = prepare(width, height, calibration, dpi, W, H, createCanvas);
  const px = (mm) => mmToPx(mm, dpi);
  const line = Math.max(1, px(0.15));
  ctx.fillStyle = '#000000';

  ctx.fillRect(0, 0, W, line);
  ctx.fillRect(0, H - line, W, line);
  ctx.fillRect(0, 0, line, H);
  ctx.fillRect(W - line, 0, line, H);

  const tickLength = (mm) => px(mm % 10 === 0 ? 3 : mm % 5 === 0 ? 2 : 1);
  for (let mm = 0; mm <= Math.floor(label.widthMm); mm += 1) {
    const x = Math.min(px(mm), W - line);
    ctx.fillRect(x, 0, line, tickLength(mm));
    ctx.fillRect(x, H - tickLength(mm), line, tickLength(mm));
  }
  for (let mm = 0; mm <= Math.floor(label.heightMm); mm += 1) {
    const y = Math.min(px(mm), H - line);
    ctx.fillRect(0, y, tickLength(mm), line);
    ctx.fillRect(W - tickLength(mm), y, tickLength(mm), line);
  }

  const cx = Math.floor(W / 2);
  const cy = Math.floor(H / 2);
  const arm = px(Math.min(label.widthMm, label.heightMm) * 0.3);
  ctx.fillRect(cx - arm, cy - Math.floor(line / 2), arm * 2, line);
  ctx.fillRect(cx - Math.floor(line / 2), cy - arm, line, arm * 2);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = line;
  ctx.beginPath();
  ctx.arc(cx, cy, px(2), 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = buildFont('bold', Math.round(px(2)), 'Arial, Helvetica, sans-serif');
  // Horizontal scale below the top ticks, vertical scale at the right edge so they never collide.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const mm of [0, 5, 10]) {
    if (mm < label.widthMm) ctx.fillText(String(mm), Math.max(px(1), px(mm)), px(3.3));
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const mm of [5, 10]) {
    if (mm < label.heightMm) ctx.fillText(String(mm), W - px(3.5), px(mm));
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`${label.widthMm}×${label.heightMm} mm · ${dpi} dpi`, cx, H - px(3.5));
  ctx.restore();
  binarizeCanvas(canvas, 128);
  return canvas;
}

/**
 * Crops the canvas (centred) if it is wider than the print head along the head axis.
 */
export function fitToPrinthead(canvas, printDirection, printheadPx, createCanvas = createDomCanvas) {
  const axis = printDirection === 'left' ? canvas.height : canvas.width;
  const max = Math.floor((printheadPx || 0) / 8) * 8;
  if (!max || axis <= max) return canvas;
  const offset = Math.floor((axis - max) / 2);
  const out = printDirection === 'left' ? createCanvas(canvas.width, max) : createCanvas(max, canvas.height);
  const ctx = out.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, printDirection === 'left' ? 0 : -offset, printDirection === 'left' ? -offset : 0);
  out.scene = canvas.scene;
  return out;
}
