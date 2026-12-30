import { mmToPx, roundMm } from './units.js';

export const DEFAULT_LAYOUT = {
  mode: 'single',
  carrierWidthMm: 50,
  carrierHeightMm: 30,
  rows: 1,
  columns: 1,
  rotationDeg: 0,
  gapXmm: 0,
  gapYmm: 0,
  margin: { top: 0, right: 0, bottom: 0, left: 0 },
  fillOrder: 'row-major',
  showGuides: false,
};

export function normalizeLayout(layout) {
  return {
    ...DEFAULT_LAYOUT,
    ...layout,
    margin: { ...DEFAULT_LAYOUT.margin, ...(layout?.margin ?? {}) },
  };
}

export function getSlotSize(label, layout) {
  const normalized = normalizeLayout(layout);
  if (normalized.mode !== 'multiple') {
    return { widthMm: label.widthMm, heightMm: label.heightMm };
  }
  return normalized.rotationDeg === 90
    ? { widthMm: label.heightMm, heightMm: label.widthMm }
    : { widthMm: label.widthMm, heightMm: label.heightMm };
}

export function planCarrierLayouts(carrier, count, rotation = 'auto', design = null, dpi = 203) {
    const carrierWidthMm = Number(carrier?.widthMm);
    const carrierHeightMm = Number(carrier?.heightMm);
    const requestedCount = Math.max(1, Math.min(5, Math.round(Number(count) || 1)));
    const margin = carrier?.margin ?? { top: 0, right: 0, bottom: 0, left: 0 };
    const gapXmm = Number(carrier?.gapXmm) || 0;
    const gapYmm = Number(carrier?.gapYmm) || 0;
    const targetDpi = Number(dpi) || 203;
    const variants = [];

    for (let rows = 1; rows <= requestedCount; rows += 1) {
      if (requestedCount % rows !== 0) continue;
      const columns = requestedCount / rows;
      for (const rotationDeg of (rotation === 'auto' ? [0, 90] : [Number(rotation) === 90 ? 90 : 0])) {
        const innerWidth = carrierWidthMm - margin.left - margin.right;
        const innerHeight = carrierHeightMm - margin.top - margin.bottom;
        const excludedReasons = [];
        if (!(carrierWidthMm > 0) || !(carrierHeightMm > 0)) excludedReasons.push('Trägermaße müssen größer als 0 mm sein.');
        if (innerWidth < 0 || innerHeight < 0) excludedReasons.push('Ränder/Abstände verkleinern oder Trägermaß prüfen.');
        if (gapXmm < 0 || gapYmm < 0) excludedReasons.push('Abstände dürfen nicht negativ sein.');

        let placeWidth = (innerWidth - (columns - 1) * gapXmm) / columns;
        let placeHeight = (innerHeight - (rows - 1) * gapYmm) / rows;
        if (rotationDeg === 90) [placeWidth, placeHeight] = [placeHeight, placeWidth];
        const widthPx = mmToPx(placeWidth, targetDpi);
        const heightPx = mmToPx(placeHeight, targetDpi);
        placeWidth = (widthPx * 25.4) / targetDpi;
        placeHeight = (heightPx * 25.4) / targetDpi;

        if (widthPx < 1 || heightPx < 1) excludedReasons.push('Der Platz ist zu klein für ein ganzes Druckpunkt-Raster.');
        if (placeWidth < 4 || placeHeight < 5) {
          excludedReasons.push('Je Etikett nur 4 × 10 mm. Weniger Etiketten wählen, Drehung ändern oder einen größeren Träger einstellen.');
        }

        let factor = null;
        if (design?.widthMm > 0 && design?.heightMm > 0) {
          factor = Math.min(placeWidth / design.widthMm, placeHeight / design.heightMm);
        }
        const warnings = [];
        if (factor !== null && factor < 0.7) warnings.push('Schrift und Codes nach dem Umrechnen prüfen und vergrößern.');
        variants.push({
          rows, columns, rotationDeg,
          widthMm: roundMm(placeWidth), heightMm: roundMm(placeHeight),
          factor, widthPx, heightPx,
          layout: {
            mode: 'multiple',
            carrierWidthMm, carrierHeightMm, rows, columns, rotationDeg,
            gapXmm, gapYmm,
            margin: { ...margin },
            fillOrder: 'row-major', showGuides: false,
          },
          excludedReasons,
          warnings,
        });
      }
    }

    const usable = variants.filter((variant) => !variant.excludedReasons.length);
    let selected = null;
    if (usable.length) {
      if (rotation === 'auto') {
        const maxFactor = Math.max(...usable.map((variant) => variant.factor ?? -Infinity));
        const best = usable.filter((variant) => (variant.factor ?? -Infinity) === maxFactor);
        selected = best.find((variant) => variant.rotationDeg === 0) ?? best[0];
      } else {
        selected = usable[0] ?? null;
      }
    }
    if (usable.length === 1) selected = usable[0];
    Object.defineProperty(variants, 'selected', { value: selected, enumerable: false });
    return variants;
}

export function calculateLayout(label, layout) {
  const normalized = normalizeLayout(layout);
  if (normalized.mode !== 'multiple') {
    return {
      layout: normalized,
      slotWidthMm: label.widthMm,
      slotHeightMm: label.heightMm,
      slots: [{
        index: 0,
        row: 0,
        column: 0,
        x: 0,
        y: 0,
        widthMm: label.widthMm,
        heightMm: label.heightMm,
      }],
      errors: [],
    };
  }

  const errors = [];
  const carrierWidthMm = normalized.carrierWidthMm;
  const carrierHeightMm = normalized.carrierHeightMm;
  const slot = getSlotSize(label, normalized);
  const margin = normalized.margin;

  if (!(carrierWidthMm > 0) || !(carrierHeightMm > 0)) errors.push('Trägermaße müssen größer als 0 mm sein.');
  if (!Number.isInteger(normalized.rows) || normalized.rows < 1) errors.push('Reihen müssen eine Ganzzahl ab 1 sein.');
  if (!Number.isInteger(normalized.columns) || normalized.columns < 1) errors.push('Spalten müssen eine Ganzzahl ab 1 sein.');
  if (![0, 90].includes(normalized.rotationDeg)) errors.push('Nur 0° oder 90° Drehung werden unterstützt.');

  const innerWidth = carrierWidthMm - margin.left - margin.right;
  const innerHeight = carrierHeightMm - margin.top - margin.bottom;
  const gridWidth = normalized.columns * slot.widthMm + (normalized.columns - 1) * normalized.gapXmm;
  const gridHeight = normalized.rows * slot.heightMm + (normalized.rows - 1) * normalized.gapYmm;
  if (gridWidth > innerWidth + 0.0001) errors.push(`Rasterbreite ${gridWidth.toFixed(1)} mm passt nicht in den Träger (${innerWidth.toFixed(1)} mm innen).`);
  if (gridHeight > innerHeight + 0.0001) errors.push(`Rasterhöhe ${gridHeight.toFixed(1)} mm passt nicht in den Träger (${innerHeight.toFixed(1)} mm innen).`);
  if (innerWidth < 0 || innerHeight < 0) errors.push('Die Außenränder sind größer als die Trägerfläche.');

  const slots = [];
  if (!errors.length) {
    const startX = margin.left + Math.max(0, (innerWidth - gridWidth) / 2);
    const startY = margin.top + Math.max(0, (innerHeight - gridHeight) / 2);
    for (let row = 0; row < normalized.rows; row += 1) {
      for (let column = 0; column < normalized.columns; column += 1) {
        slots.push({
          index: slots.length,
          row,
          column,
          x: startX + column * (slot.widthMm + normalized.gapXmm),
          y: startY + row * (slot.heightMm + normalized.gapYmm),
          widthMm: slot.widthMm,
          heightMm: slot.heightMm,
        });
      }
    }
    if (normalized.fillOrder === 'column-major') {
      slots.sort((a, b) => a.column - b.column || a.row - b.row);
      slots.forEach((slot, index) => { slot.index = index; });
    }
  }

  return {
    layout: normalized,
    slotWidthMm: slot.widthMm,
    slotHeightMm: slot.heightMm,
    slots,
    errors,
  };
}

export function suggestLayouts(label) {
  const carriers = [
    { widthMm: 50, heightMm: 30 },
    { widthMm: 40, heightMm: 30 },
    { widthMm: 30, heightMm: 20 },
  ];
  const suggestions = [];
  for (const carrier of carriers) {
    for (const rotationDeg of [0, 90]) {
      const candidate = normalizeLayout({
        mode: 'multiple',
        ...carrier,
        rows: 1,
        columns: 1,
        rotationDeg,
      });
      const slot = getSlotSize(label, candidate);
      if (slot.widthMm <= 0 || slot.heightMm <= 0) continue;
      const columns = Math.floor(carrier.widthMm / slot.widthMm);
      const rows = Math.floor(carrier.heightMm / slot.heightMm);
      if (columns < 1 || rows < 1) continue;
      for (const [r, c] of [[rows, 1], [1, columns], [rows, columns]]) {
        const next = { ...candidate, rows: r, columns: c };
        const result = calculateLayout(label, next);
        if (!result.errors.length && r * c > 1) {
          suggestions.push({
            ...next,
            capacity: r * c,
            label: `${r * c} Etiketten · ${slot.widthMm} × ${slot.heightMm} mm${rotationDeg ? ' · gedreht' : ''}`,
          });
        }
      }
    }
  }
  const unique = new Map();
  for (const suggestion of suggestions) {
    const key = `${suggestion.carrierWidthMm}x${suggestion.carrierHeightMm}-${suggestion.rows}x${suggestion.columns}-${suggestion.rotationDeg}`;
    if (!unique.has(key)) unique.set(key, suggestion);
  }
  return [...unique.values()].sort((a, b) =>
    (b.carrierWidthMm * b.carrierHeightMm - a.carrierWidthMm * a.carrierHeightMm)
    || (b.capacity - a.capacity));
}

export function scaleTemplate(template, factor, offset = { x: 0, y: 0 }, newLabelSize = null) {
  const next = structuredClone(template);
  const scale = Number(factor);
  if (!Number.isFinite(scale) || scale <= 0) throw new Error('Skalierfaktor muss größer als 0 sein.');

  const boxes = next.elements.map((element) => element.type === 'line'
    ? {
        x: Math.min(element.x1, element.x2), y: Math.min(element.y1, element.y2),
        width: Math.abs(element.x2 - element.x1), height: Math.abs(element.y2 - element.y1),
      }
    : { x: element.x, y: element.y, width: element.w, height: element.h });
  const oldMinX = boxes.length ? Math.min(...boxes.map((box) => box.x)) : 0;
  const oldMinY = boxes.length ? Math.min(...boxes.map((box) => box.y)) : 0;
  const oldMaxX = boxes.length ? Math.max(...boxes.map((box) => box.x + box.width)) : 0;
  const oldMaxY = boxes.length ? Math.max(...boxes.map((box) => box.y + box.height)) : 0;
  const scaledWidth = (oldMaxX - oldMinX) * scale;
  const scaledHeight = (oldMaxY - oldMinY) * scale;
  const labelWidth = Number(newLabelSize?.widthMm) || next.label.widthMm;
  const labelHeight = Number(newLabelSize?.heightMm) || next.label.heightMm;
  const centerX = (labelWidth - scaledWidth) / 2 - oldMinX * scale;
  const centerY = (labelHeight - scaledHeight) / 2 - oldMinY * scale;

  for (const element of next.elements) {
    if (element.type === 'line') {
      element.x1 = roundMm(element.x1 * scale + centerX + (offset.x ?? 0));
      element.x2 = roundMm(element.x2 * scale + centerX + (offset.x ?? 0));
      element.y1 = roundMm(element.y1 * scale + centerY + (offset.y ?? 0));
      element.y2 = roundMm(element.y2 * scale + centerY + (offset.y ?? 0));
      element.strokeWidthMm = roundMm(element.strokeWidthMm * scale);
    } else {
      element.x = roundMm(element.x * scale + centerX + (offset.x ?? 0));
      element.y = roundMm(element.y * scale + centerY + (offset.y ?? 0));
      element.w = roundMm(element.w * scale);
      element.h = roundMm(element.h * scale);
      if ('fontSizePt' in element) element.fontSizePt = roundMm(element.fontSizePt * scale);
      if ('cornerRadiusMm' in element) element.cornerRadiusMm = roundMm(element.cornerRadiusMm * scale);
      if ('strokeWidthMm' in element) element.strokeWidthMm = roundMm(element.strokeWidthMm * scale);
    }
  }

  next.label.widthMm = roundMm(labelWidth);
  next.label.heightMm = roundMm(labelHeight);
  next.label.cornerRadiusMm = roundMm(next.label.cornerRadiusMm * scale);
  for (const side of ['top', 'right', 'bottom', 'left']) {
    next.label.marginsMm[side] = roundMm((next.label.marginsMm[side] ?? 0) * scale);
  }
  return next;
}

export function expandItems(items) {
  const expanded = [];
  for (const item of items) {
    const copies = Math.max(1, Math.round(Number(item.copies) || 1));
    for (let copy = 0; copy < copies; copy += 1) {
      expanded.push({ ...item, copies: 1, copyIndex: copy + 1 });
    }
  }
  return expanded;
}

export function packSeries(items, label, layout) {
  const normalized = normalizeLayout(layout);
  if (normalized.mode !== 'multiple') {
    return expandItems(items).map((item, index) => ({
      index,
      carrierIndex: index + 1,
      slots: [{ index: 0, row: 0, column: 0, x: 0, y: 0, widthMm: label.widthMm, heightMm: label.heightMm, item }],
    }));
  }
  const calculated = calculateLayout(label, normalized);
  if (calculated.errors.length) return { pages: [], errors: calculated.errors };
  const expanded = expandItems(items);
  const pages = [];
  for (let start = 0; start < expanded.length; start += calculated.slots.length) {
    const slots = calculated.slots.map((slot, index) => ({
      ...slot,
      item: expanded[start + index] ?? null,
    }));
    pages.push({ index: pages.length, carrierIndex: pages.length + 1, slots });
  }
  return { pages, errors: [] };
}
