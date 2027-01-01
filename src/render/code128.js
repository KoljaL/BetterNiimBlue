import { t } from '../i18n/index.js';

// Bar/space module widths for symbol values 0..105, followed by the stop pattern (106).
export const PATTERNS = (
  '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 ' +
  '113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 ' +
  '212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 ' +
  '113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 ' +
  '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 ' +
  '241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 ' +
  '214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 ' +
  '211232 2331112'
).split(' ');

export const START = { A: 103, B: 104, C: 105 };
export const STOP = 106;
const SWITCH_TO = { A: 101, B: 100, C: 99 };

const isDigit = (ch) => ch >= '0' && ch <= '9';

function digitRun(data, from) {
  let n = from;
  while (n < data.length && isDigit(data[n])) n += 1;
  return n - from;
}

// Set A is needed for control characters, set B for lower case; pick whichever comes first.
function textSet(data, from) {
  for (let i = from; i < data.length; i += 1) {
    const c = data.charCodeAt(i);
    if (c < 32) return 'A';
    if (c >= 96) return 'B';
  }
  return 'B';
}

function symbolValue(code, set) {
  return set === 'A' && code < 32 ? code + 64 : code - 32;
}

/** Symbol values including start, check and stop symbol. */
export function encodeCode128Symbols(data) {
  if (typeof data !== 'string' || data.length === 0) {
    throw new Error(t('errors.code128.empty'));
  }
  for (const ch of data) {
    if (ch.codePointAt(0) > 127) throw new Error(t('errors.code128.nonAscii', { ch }));
  }

  const leading = digitRun(data, 0);
  let set = leading >= 4 || (leading === 2 && data.length === 2) ? 'C' : textSet(data, 0);
  const symbols = [START[set]];
  const switchTo = (next) => {
    symbols.push(SWITCH_TO[next]);
    set = next;
  };

  let i = 0;
  while (i < data.length) {
    if (set === 'C') {
      if (digitRun(data, i) >= 2) {
        symbols.push(Number(data.slice(i, i + 2)));
        i += 2;
      } else {
        switchTo(textSet(data, i));
      }
      continue;
    }
    const run = digitRun(data, i);
    if (run >= 6 || (run >= 4 && i + run === data.length)) {
      if (run % 2 === 1) {
        symbols.push(symbolValue(data.charCodeAt(i), set));
        i += 1;
      }
      switchTo('C');
      continue;
    }
    const code = data.charCodeAt(i);
    if (set === 'B' && code < 32) switchTo('A');
    else if (set === 'A' && code >= 96) switchTo('B');
    symbols.push(symbolValue(code, set));
    i += 1;
  }

  const checksum = symbols.reduce((sum, value, pos) => sum + value * Math.max(pos, 1), 0) % 103;
  symbols.push(checksum, STOP);
  return symbols;
}

/** Bit array (1 = bar) without quiet zones. */
export function encodeCode128(data) {
  const bits = [];
  for (const value of encodeCode128Symbols(data)) {
    let bar = 1;
    for (const width of PATTERNS[value]) {
      for (let i = 0; i < Number(width); i += 1) bits.push(bar);
      bar = 1 - bar;
    }
  }
  return bits;
}
