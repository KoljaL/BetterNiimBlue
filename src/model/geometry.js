import { t } from '../i18n/index.js';

export function elementCenter(element) {
  if (element.type === 'line') {
    return { x: (element.x1 + element.x2) / 2, y: (element.y1 + element.y2) / 2 };
  }
  return { x: element.x + element.w / 2, y: element.y + element.h / 2 };
}

export function rotatePoint(x, y, centerX, centerY, rotationDeg = 0) {
  const rotation = ((rotationDeg % 360) + 360) % 360;
  const dx = x - centerX;
  const dy = y - centerY;
  if (rotation === 90) return { x: centerX - dy, y: centerY + dx };
  if (rotation === 180) return { x: centerX - dx, y: centerY - dy };
  if (rotation === 270) return { x: centerX + dy, y: centerY - dx };
  const angle = (rotation * Math.PI) / 180;
  return {
    x: centerX + dx * Math.cos(angle) - dy * Math.sin(angle),
    y: centerY + dx * Math.sin(angle) + dy * Math.cos(angle),
  };
}

export function rotateElementPoint(element, x, y, rotationDeg = element.rotationDeg ?? 0) {
  const center = elementCenter(element);
  return rotatePoint(x, y, center.x, center.y, rotationDeg);
}

export function elementEndpoints(element) {
  if (element.type !== 'line') throw new TypeError(t('errors.geometry.endpointsLineOnly'));
  return [
    rotateElementPoint(element, element.x1, element.y1),
    rotateElementPoint(element, element.x2, element.y2),
  ];
}

export function getElementBounds(element) {
  if (element.type === 'line') {
    const [first, second] = elementEndpoints(element);
    const x = Math.min(first.x, second.x);
    const y = Math.min(first.y, second.y);
    return { x, y, w: Math.max(first.x, second.x) - x, h: Math.max(first.y, second.y) - y };
  }
  const center = elementCenter(element);
  const swap = [90, 270].includes(element.rotationDeg ?? 0);
  const w = swap ? element.h : element.w;
  const h = swap ? element.w : element.h;
  return { x: center.x - w / 2, y: center.y - h / 2, w, h };
}

export function elementBoxFromBounds(element, bounds) {
  if (element.type === 'line') throw new TypeError(t('errors.geometry.noBoxForLines'));
  const swap = [90, 270].includes(element.rotationDeg ?? 0);
  const w = swap ? bounds.h : bounds.w;
  const h = swap ? bounds.w : bounds.h;
  const centerX = bounds.x + bounds.w / 2;
  const centerY = bounds.y + bounds.h / 2;
  return { x: centerX - w / 2, y: centerY - h / 2, w, h };
}
