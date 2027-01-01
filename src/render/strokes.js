export const STROKE_PATTERNS = {
  solid: { dashArray: [], lineCap: 'butt' },
  dashed: { dashArray: [8, 4], lineCap: 'butt' },
  dotted: { dashArray: [1, 3], lineCap: 'round' },
};

export function strokePattern(style = 'solid') {
  return STROKE_PATTERNS[style] ?? STROKE_PATTERNS.solid;
}
