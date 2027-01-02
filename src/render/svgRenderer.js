/** SVG preview of the shared scene. Coordinates are print pixels (viewBox). */
import { strokePattern } from './strokes.js';

export const SVG_NS = 'http://www.w3.org/2000/svg';

export function svgEl(name, attrs = {}, parent = null) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  parent?.appendChild(node);
  return node;
}

function roundRectD({ x, y, w, h, r }) {
  if (r <= 0) return `M${x} ${y}h${w}v${h}h${-w}Z`;
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}`
    + `A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}`
    + `V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
}

let clipSerial = 0;

function appendText(parent, text) {
  clipSerial += 1;
  const clipId = `clip-${clipSerial}`;
  const clip = svgEl('clipPath', { id: clipId }, parent);
  svgEl('rect', { x: text.clip.x, y: text.clip.y, width: text.clip.w, height: text.clip.h }, clip);
  const node = svgEl('text', {
    'clip-path': `url(#${clipId})`,
    'font-family': text.fontFamily,
    'font-size': text.fontSizePx,
    'font-weight': text.fontWeight,
    'font-style': text.fontStyle,
    'text-decoration': text.underline ? 'underline' : undefined,
    'letter-spacing': text.letterSpacingPx > 0 ? `${text.letterSpacingPx}px` : undefined,
    'text-anchor': text.align === 'center' ? 'middle' : text.align === 'right' ? 'end' : 'start',
    'text-rendering': 'geometricPrecision',
    fill: text.fill ?? '#000000',
    style: 'white-space: pre',
  }, parent);
  node.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve');
  for (const line of text.lines) {
    svgEl('tspan', { x: line.x, y: line.y }, node).textContent = line.text;
  }
}

function appendRect(parent, item) {
  const { outer, inner, sw, fill } = item;
  const strokeColor = item.strokeColor ?? '#000000';
  const fillColor = fill === 'black' ? '#000000' : fill === 'white' ? '#ffffff' : null;
  if (item.lineStyle !== 'solid') {
    if (fillColor) svgEl('path', { d: roundRectD(item.fillShape), fill: fillColor }, parent);
    if (item.strokePath.sw > 0) {
      const pattern = strokePattern(item.lineStyle);
      svgEl('path', {
        d: roundRectD(item.strokePath),
        fill: 'none',
        stroke: strokeColor,
        'stroke-width': item.strokePath.sw,
        'stroke-dasharray': pattern.dashArray.join(' '),
        'stroke-linecap': pattern.lineCap,
      }, parent);
    }
    return;
  }
  if (fillColor && sw > 0 && fillColor === strokeColor) {
    svgEl('path', { d: roundRectD(outer), fill: fillColor }, parent);
    return;
  }
  if (fillColor && (sw === 0 || inner)) {
    svgEl('path', { d: roundRectD(sw > 0 ? inner : outer), fill: fillColor }, parent);
  }
  if (sw > 0) {
    svgEl('path', { d: roundRectD(outer) + (inner ? roundRectD(inner) : ''), fill: strokeColor, 'fill-rule': 'evenodd' }, parent);
  }
}

function appendLine(parent, line) {
  const color = line.color ?? '#000000';
  if (line.rect) {
    svgEl('rect', { x: line.rect.x, y: line.rect.y, width: line.rect.w, height: line.rect.h, fill: color }, parent);
  } else {
    svgEl('line', {
      x1: line.x1, y1: line.y1, x2: line.x2, y2: line.y2,
      stroke: color, 'stroke-width': line.width,
      'stroke-dasharray': line.dashArray.length ? line.dashArray.join(' ') : undefined,
      'stroke-linecap': line.lineCap,
    }, parent);
  }
}

function appendEllipse(parent, item) {
  const { x, y, w, h } = item.box;
  const fill = item.fill === 'black' ? '#000000' : item.fill === 'white' ? '#ffffff' : 'none';
  if (fill !== 'none') {
    svgEl('ellipse', { cx: x + w / 2, cy: y + h / 2, rx: w / 2, ry: h / 2, fill }, parent);
  }
  if (item.ellipse.sw > 0) {
    const { cx, cy, rx, ry, sw } = item.ellipse;
    const pattern = strokePattern(item.lineStyle);
    svgEl('ellipse', {
      cx, cy, rx, ry, fill: 'none', stroke: item.strokeColor ?? '#000000', 'stroke-width': sw,
      'stroke-dasharray': pattern.dashArray.length ? pattern.dashArray.join(' ') : undefined,
      'stroke-linecap': pattern.lineCap,
    }, parent);
  }
}

function appendCode(parent, item) {
  const { code, text } = item;
  if (code.background) {
    const b = code.background;
    svgEl('rect', { x: b.x, y: b.y, width: b.w, height: b.h, fill: '#ffffff' }, parent);
    const d = code.rects.map((r) => `M${r.x} ${r.y}h${r.w}v${r.h}h${-r.w}Z`).join('');
    svgEl('path', { d, fill: '#000000', 'shape-rendering': 'crispEdges' }, parent);
  }
  if (text) appendText(parent, text);
}

function appendSvg(parent, item) {
  const { x, y, w, h } = item.box;
  const bg = item.svg?.background;
  if (bg === 'white' || bg === 'black') {
    svgEl('rect', { x, y, width: w, height: h, fill: bg === 'white' ? '#ffffff' : '#000000' }, parent);
  }
  const raster = item.svg?.raster;
  if (raster?.dataUrl) {
    svgEl('image', {
      href: raster.dataUrl,
      x, y, width: w, height: h,
      preserveAspectRatio: 'none',
      'image-rendering': 'pixelated',
    }, parent);
    return;
  }
  if (item.svg?.error) {
    svgEl('rect', {
      x: x + 0.5, y: y + 0.5, width: Math.max(0, w - 1), height: Math.max(0, h - 1),
      fill: 'none', stroke: '#b42318', 'stroke-width': 1, 'stroke-dasharray': '3 2',
      class: 'svg-raster-error',
    }, parent);
    svgEl('line', { x1: x + 1, y1: y + 1, x2: x + w - 1, y2: y + h - 1, stroke: '#b42318', 'stroke-width': 1 }, parent);
    svgEl('line', { x1: x + w - 1, y1: y + 1, x2: x + 1, y2: y + h - 1, stroke: '#b42318', 'stroke-width': 1 }, parent);
    return;
  }
  if (item.svg?.fallbackHref) {
    svgEl('image', {
      href: item.svg.fallbackHref,
      x, y, width: w, height: h,
      preserveAspectRatio: 'xMidYMid meet',
      style: item.svg.invert ? 'filter: invert(1)' : undefined,
    }, parent);
  }
}

export function appendItem(parent, item) {
  if (item.type === 'text') {
    if (item.textBackground) {
      const b = item.textBackground;
      svgEl('rect', { x: b.x, y: b.y, width: b.w, height: b.h, fill: b.color }, parent);
    }
    appendText(parent, item.text);
  }
  else if (item.type === 'rect') appendRect(parent, item);
  else if (item.type === 'ellipse') appendEllipse(parent, item);
  else if (item.type === 'line') appendLine(parent, item.line);
  else if (item.type === 'svg') appendSvg(parent, item);
  else appendCode(parent, item);
}

/** Label background plus one `<g data-el-id>` per element. */
export function renderScene(parent, scene, label, cornerRadiusPx) {
  svgEl('rect', {
    class: 'label-bg', x: 0, y: 0, width: scene.widthPx, height: scene.heightPx, rx: cornerRadiusPx, fill: '#ffffff',
  }, parent);
  for (const item of scene.items) {
    const transform = item.rotationDeg
      ? `rotate(${item.rotationDeg} ${item.rotationCenter.x} ${item.rotationCenter.y})`
      : undefined;
    const group = svgEl('g', { 'data-el-id': item.id, class: `el el-${item.type}`, transform }, parent);
    appendItem(group, item);
  }
}
