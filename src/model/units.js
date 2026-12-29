export const MM_PER_INCH = 25.4;

export function mmToPx(mm, dpi) {
  return Math.round((mm * dpi) / MM_PER_INCH);
}

export function ptToPx(pt, dpi) {
  return (pt * dpi) / 72;
}

export function pxToPt(px, dpi) {
  return (px * 72) / dpi;
}

export function pxToMm(px, dpi) {
  return (px * MM_PER_INCH) / dpi;
}

export function alignTo8(px) {
  return Math.ceil(px / 8) * 8;
}

export function roundMm(mm, digits = 2) {
  const f = 10 ** digits;
  return Math.round(mm * f) / f;
}

/**
 * Pixel sizes of a label. The axis running along the print head is padded to a
 * multiple of 8 ("top" → width, "left" → height).
 */
export function getPrintSize(label, printDirection = 'top') {
  const contentWidth = Math.max(1, mmToPx(label.widthMm, label.dpi));
  const contentHeight = Math.max(1, mmToPx(label.heightMm, label.dpi));
  return {
    contentWidth,
    contentHeight,
    width: printDirection === 'left' ? contentWidth : alignTo8(contentWidth),
    height: printDirection === 'left' ? alignTo8(contentHeight) : contentHeight,
  };
}
