import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';

/** Loads a classic browser script from vendor/ so that its global `var` is defined. */
export function loadVendor(name) {
  runInThisContext(readFileSync(new URL(`../vendor/${name}`, import.meta.url), 'utf8'), { filename: name });
}

/** Deterministic stand-in for canvas text measurement: every character is half an em wide. */
export const fakeMeasurer = {
  width: (text, font) => text.length * Number(/([\d.]+)px/.exec(font)[1]) * 0.5,
  metrics: (font, sizePx) => ({ ascent: sizePx * 0.8, descent: sizePx * 0.2 }),
};

export function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    map,
  };
}
