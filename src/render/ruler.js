/** Pure millimeter ruler tick calculation matching the canvas DPI geometry. */
import { mmToPx } from '../model/units.js';

const MAJOR_STEPS_MM = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500];

const MINOR_CANDIDATES = {
  1: [0.25, 0.5, 1],
  2: [0.5, 1, 2],
  5: [1, 5],
  10: [1, 2, 5, 10],
  20: [2, 5, 10, 20],
  25: [5, 25],
  50: [10, 25, 50],
  100: [10, 20, 25, 50, 100],
  200: [20, 50, 100, 200],
  500: [50, 100, 250, 500],
};

function roundStep(value) {
  return Math.round(value * 1000) / 1000;
}

/**
 * Chooses readable major and minor tick spacing (in mm) for the current scale.
 */
export function chooseRulerSteps(pxPerMm, { compact = false } = {}) {
  const safePxPerMm = Math.max(0.01, Number(pxPerMm) || 0.01);
  const minLabelGapPx = compact ? 30 : 38;
  const minTickGapPx = compact ? 6 : 5;
  const majorMm = MAJOR_STEPS_MM.find((step) => step * safePxPerMm >= minLabelGapPx)
    ?? MAJOR_STEPS_MM[MAJOR_STEPS_MM.length - 1];
  const minorOptions = MINOR_CANDIDATES[majorMm] ?? [majorMm];
  const minorMm = minorOptions.find((step) => step * safePxPerMm >= minTickGapPx) ?? majorMm;
  return { majorMm, minorMm };
}

/**
 * Builds ruler ticks in scaled canvas pixels using the label's DPI conversion.
 */
export function buildRulerTicks(lengthMm, dpi, scale, { compact = false } = {}) {
  const totalMm = Math.max(0, Number(lengthMm) || 0);
  const safeScale = Math.max(0.01, Number(scale) || 0.01);
  const pxPerMm = mmToPx(1, dpi) * safeScale;
  const { majorMm, minorMm } = chooseRulerSteps(pxPerMm, { compact });
  const count = Math.floor((totalMm + 1e-6) / minorMm);
  const majorEvery = Math.max(1, Math.round(majorMm / minorMm));
  const midEvery = majorEvery % 2 === 0 && majorEvery >= 4 ? majorEvery / 2 : 0;
  const ticks = [];

  for (let i = 0; i <= count; i += 1) {
    const mm = roundStep(i * minorMm);
    const major = i % majorEvery === 0;
    const mid = !major && midEvery > 0 && i % midEvery === 0;
    ticks.push({
      mm,
      px: mmToPx(mm, dpi) * safeScale,
      major,
      mid,
      label: major ? String(mm).replace('.', ',') : '',
    });
  }

  return { majorMm, minorMm, pxPerMm, lengthPx: mmToPx(totalMm, dpi) * safeScale, ticks };
}
