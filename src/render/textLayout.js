import { MM_PER_INCH, ptToPx } from '../model/units.js';

const SHRINK_STEP_PT = 0.5;
const SHRINK_MIN_PT = 4;
const EPS = 0.5;

export const buildFont = (weight, sizePx, family, style = 'normal') => `${style} ${weight} ${sizePx}px ${family}`;

const graphemeSegmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  : null;

const graphemes = (text) => {
  if (graphemeSegmenter) {
    return [...graphemeSegmenter.segment(text)]
      .map(({ segment }) => segment);
  }
  return Array.from(text);
};

/** Measures text with one shared offscreen canvas, used by both renderers. */
export function createCanvasMeasurer(doc = document) {
  const ctx = doc.createElement('canvas').getContext('2d');
  const setFont = (font) => {
    ctx.font = font;
    if ('textRendering' in ctx) ctx.textRendering = 'geometricPrecision';
  };
  return {
    width(text, font) {
      setFont(font);
      return ctx.measureText(text).width;
    },
    metrics(font, sizePx) {
      setFont(font);
      const m = ctx.measureText('Mgj');
      return {
        ascent: m.fontBoundingBoxAscent ?? sizePx * 0.8,
        descent: m.fontBoundingBoxDescent ?? sizePx * 0.2,
      };
    },
  };
}

/** Greedy word wrap; words longer than the box are broken between characters. */
export function wrapParagraph(paragraph, maxWidth, widthOf) {
  if (widthOf(paragraph) <= maxWidth) return { lines: [paragraph], brokeWord: false };
  const tokens = paragraph.split(/(\s+)/);
  const lines = [];
  let line = '';
  let space = '';
  let brokeWord = false;

  for (const token of tokens) {
    if (token === '') continue;
    if (/^\s+$/.test(token)) {
      space = token;
      continue;
    }
    const candidate = line === '' ? (lines.length ? '' : space) + token : line + space + token;
    space = '';
    if (widthOf(candidate) <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line !== '') {
      lines.push(line);
      line = '';
    }
    if (widthOf(token) <= maxWidth) {
      line = token;
      continue;
    }
    brokeWord = true;
    for (const ch of graphemes(token)) {
      if (line !== '' && widthOf(line + ch) > maxWidth) {
        lines.push(line);
        line = ch;
      } else {
        line += ch;
      }
    }
  }
  if (line !== '' || lines.length === 0) lines.push(line);
  return { lines, brokeWord };
}

/**
 * @param {object} spec {value, box:{x,y,w,h} in px, dpi, fontSizePt, fontFamily, fontWeight,
 *   fontStyle, underline, textTransform, letterSpacingMm, align, verticalAlign, lineHeight, overflow}
 * @returns positions of every line (x = anchor, y = alphabetic baseline)
 */
export function layoutText(spec, measurer) {
  const {
    value, box, dpi, fontSizePt, fontFamily, fontWeight = 'normal',
    fontStyle = 'normal', underline = false, textTransform = 'none', letterSpacingMm = 0,
    align = 'left', verticalAlign = 'top', lineHeight = 1.2, overflow = 'clip',
  } = spec;
  const textValue = textTransform === 'uppercase' ? String(value).toLocaleUpperCase()
    : textTransform === 'lowercase' ? String(value).toLocaleLowerCase()
      : String(value);
  const paragraphs = textValue.replace(/\r\n?/g, '\n').split('\n');
  const letterSpacingPx = (letterSpacingMm * dpi) / MM_PER_INCH;

  const measureAt = (pt, wrap) => {
    const sizePx = ptToPx(pt, dpi);
    const font = buildFont(fontWeight, sizePx, fontFamily, fontStyle);
    const widthOf = (t) => measurer.width(t, font) + letterSpacingPx * Math.max(0, graphemes(t).length - 1);
    let lines = paragraphs;
    let brokeWord = false;
    if (wrap) {
      lines = [];
      for (const p of paragraphs) {
        const wrapped = wrapParagraph(p, box.w, widthOf);
        lines.push(...wrapped.lines);
        brokeWord ||= wrapped.brokeWord;
      }
    }
    const lineHeightPx = sizePx * lineHeight;
    const tooWide = lines.some((l) => widthOf(l) > box.w + EPS);
    const tooHigh = lines.length * lineHeightPx > box.h + EPS;
    return { pt, sizePx, font, lines, lineHeightPx, brokeWord, tooWide, tooHigh };
  };

  let result;
  if (overflow === 'shrink') {
    const minPt = Math.min(SHRINK_MIN_PT, fontSizePt);
    for (let pt = fontSizePt; ; pt = Math.max(minPt, pt - SHRINK_STEP_PT)) {
      result = measureAt(pt, true);
      // Breaking a word only counts as fitting once the minimum size is reached.
      const fits = !result.tooWide && !result.tooHigh && (!result.brokeWord || pt <= minPt);
      if (fits || pt <= minPt) break;
    }
  } else {
    result = measureAt(fontSizePt, overflow !== 'clip');
  }

  const overflows = result.tooWide || result.tooHigh;
  let { lines } = result;
  const { lineHeightPx, sizePx, font } = result;
  if (overflow === 'wrap') {
    const maxLines = Math.max(1, Math.floor((box.h + EPS) / lineHeightPx));
    lines = lines.slice(0, maxLines);
  }

  const blockHeight = lines.length * lineHeightPx;
  const free = Math.max(0, box.h - blockHeight);
  const offset = verticalAlign === 'middle' ? free / 2 : verticalAlign === 'bottom' ? free : 0;
  const { ascent, descent } = measurer.metrics(font, sizePx);
  const x = align === 'center' ? box.x + box.w / 2 : align === 'right' ? box.x + box.w : box.x;

  return {
    lines: lines.map((text, i) => {
      const width = measurer.width(text, font) + letterSpacingPx * Math.max(0, graphemes(text).length - 1);
      return {
        text,
        x,
        startX: align === 'center' ? x - width / 2 : align === 'right' ? x - width : x,
        width,
        y: Math.round(box.y + offset + i * lineHeightPx + (lineHeightPx - ascent - descent) / 2 + ascent),
      };
    }),
    font,
    fontSizePx: sizePx,
    fontSizePt: result.pt,
    fontFamily,
    fontWeight,
    fontStyle,
    underline,
    textTransform,
    letterSpacingPx,
    align,
    clip: { ...box },
    overflows,
    hasOverflow: (overflow === 'warn' || overflow === 'shrink') && overflows,
  };
}
