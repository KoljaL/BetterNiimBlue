import { encodeCode128 } from './code128.js';
import { ptToPx, pxToPt } from '../model/units.js';
import { t } from '../i18n/index.js';

const TEXT_LINE_HEIGHT = 1.15;

export function getQrMatrix(value, errorCorrection, qrcodeLib) {
  if (!qrcodeLib) throw new Error(t('errors.barcode.qrLibMissing'));
  qrcodeLib.stringToBytes = qrcodeLib.stringToBytesFuncs['UTF-8'];
  const qr = qrcodeLib(0, errorCorrection);
  qr.addData(value, 'Byte');
  qr.make();
  return { size: qr.getModuleCount(), isDark: (r, c) => qr.isDark(r, c) };
}

/** Integer module size for a square QR code centred in `box`. */
export function layoutQr(matrixSize, box, quietZoneModules) {
  const total = matrixSize + 2 * quietZoneModules;
  const modulePx = Math.floor(Math.min(box.w, box.h) / total);
  if (modulePx < 1) return { modulePx, isUnreadable: true, total };
  const size = modulePx * total;
  const x = box.x + Math.floor((box.w - size) / 2);
  const y = box.y + Math.floor((box.h - size) / 2);
  return {
    modulePx,
    isUnreadable: false,
    total,
    background: { x, y, w: size, h: size },
    originX: x + quietZoneModules * modulePx,
    originY: y + quietZoneModules * modulePx,
  };
}

/** Integer module width for a Code 128 bar pattern centred horizontally in `box`. */
export function layoutCode128(bitCount, box, quietZoneModules) {
  const total = bitCount + 2 * quietZoneModules;
  const modulePx = Math.floor(box.w / total);
  if (modulePx < 1 || box.h < 1) return { modulePx, isUnreadable: true, total };
  const width = modulePx * total;
  const x = box.x + Math.floor((box.w - width) / 2);
  return {
    modulePx,
    isUnreadable: false,
    total,
    background: { x, y: box.y, w: width, h: box.h },
    originX: x + quietZoneModules * modulePx,
  };
}

// Merges horizontally adjacent dark modules into one rectangle.
function runs(count, isDark, emit) {
  let start = -1;
  for (let i = 0; i <= count; i += 1) {
    const dark = i < count && isDark(i);
    if (dark && start < 0) start = i;
    if (!dark && start >= 0) {
      emit(start, i - start);
      start = -1;
    }
  }
}

/** Height of the human readable line: ~20 % of the box, within 8–10 pt, at most 40 %. */
export function textHeightPx(boxHeight, dpi) {
  const preferred = Math.min(ptToPx(10, dpi), Math.max(ptToPx(8, dpi), boxHeight * 0.2));
  return Math.min(Math.round(preferred), Math.floor(boxHeight * 0.4));
}

/**
 * Geometry of a `qr` or `barcode` element shared by both renderers. All values are integer pixels.
 */
export function layoutCode(element, value, box, dpi, qrcodeLib) {
  const result = { isUnreadable: false, isEmpty: false, error: null, modulePx: 0, background: null, rects: [], text: null };
  let codeBox = box;

  if (element.type === 'barcode' && element.showText) {
    const h = textHeightPx(box.h, dpi);
    codeBox = { ...box, h: box.h - h };
    if (h > 0 && value !== '') {
      result.text = {
        value,
        box: { x: box.x, y: box.y + box.h - h, w: box.w, h },
        fontSizePt: pxToPt(h / TEXT_LINE_HEIGHT, dpi),
        lineHeight: TEXT_LINE_HEIGHT,
      };
    }
  }

  if (value === '') {
    result.isEmpty = true;
    return result;
  }

  try {
    if (element.type === 'qr') {
      const matrix = getQrMatrix(value, element.errorCorrection, qrcodeLib);
      const layout = layoutQr(matrix.size, codeBox, element.quietZoneModules);
      Object.assign(result, { modulePx: layout.modulePx, isUnreadable: layout.isUnreadable });
      if (layout.isUnreadable) return result;
      result.background = layout.background;
      const m = layout.modulePx;
      for (let r = 0; r < matrix.size; r += 1) {
        runs(matrix.size, (c) => matrix.isDark(r, c), (c, len) => {
          result.rects.push({ x: layout.originX + c * m, y: layout.originY + r * m, w: len * m, h: m });
        });
      }
    } else {
      const bits = encodeCode128(value);
      const layout = layoutCode128(bits.length, codeBox, element.quietZoneModules);
      Object.assign(result, { modulePx: layout.modulePx, isUnreadable: layout.isUnreadable });
      if (layout.isUnreadable) return result;
      result.background = layout.background;
      const m = layout.modulePx;
      runs(bits.length, (i) => bits[i] === 1, (i, len) => {
        result.rects.push({ x: layout.originX + i * m, y: codeBox.y, w: len * m, h: codeBox.h });
      });
    }
  } catch (e) {
    result.error = typeof e === 'string' ? t('errors.barcode.qrPrefix', { error: e }) : e.message;
  }
  return result;
}
