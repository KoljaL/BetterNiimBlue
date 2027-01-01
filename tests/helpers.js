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

function decodeXmlEntities(str) {
  return String(str)
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');
}

/** Minimal XML DOMParser stand-in for Node unit tests covering SVG sanitization. */
export function createXmlDomParser() {
  return class FakeDOMParser {
    parseFromString(source) {
      let i = 0;
      const len = source.length;
      const errorDoc = () => ({
        documentElement: null,
        querySelector: (sel) => (sel === 'parsererror' ? { tagName: 'parsererror' } : null),
      });

      const skipWs = () => { while (i < len && /\s/.test(source[i])) i += 1; };
      const parseAttrs = () => {
        const attrs = [];
        while (i < len) {
          skipWs();
          if (source[i] === '>' || (source[i] === '/' && source[i + 1] === '>')) break;
          const nameStart = i;
          while (i < len && /[^\s=/>]/.test(source[i])) i += 1;
          const name = source.slice(nameStart, i);
          if (!name) return null;
          skipWs();
          if (source[i] !== '=') return null;
          i += 1;
          skipWs();
          const quote = source[i];
          if (quote !== '"' && quote !== "'") return null;
          i += 1;
          const valStart = i;
          while (i < len && source[i] !== quote) i += 1;
          if (source[i] !== quote) return null;
          const value = decodeXmlEntities(source.slice(valStart, i));
          i += 1;
          attrs.push({ name, value });
        }
        return attrs;
      };

      const stack = [{ childNodes: [] }];
      while (i < len) {
        if (source[i] === '<') {
          if (source.startsWith('<!--', i)) {
            const end = source.indexOf('-->', i + 4);
            if (end < 0) return errorDoc();
            i = end + 3;
          } else if (source.startsWith('<?', i)) {
            const end = source.indexOf('?>', i + 2);
            if (end < 0) return errorDoc();
            i = end + 2;
          } else if (source.startsWith('</', i)) {
            i += 2;
            const end = source.indexOf('>', i);
            if (end < 0) return errorDoc();
            const closeName = source.slice(i, end).trim();
            i = end + 1;
            const current = stack.pop();
            if (!current || current.tagName !== closeName) return errorDoc();
          } else {
            i += 1;
            const nameStart = i;
            while (i < len && /[^\s/>]/.test(source[i])) i += 1;
            const tagName = source.slice(nameStart, i);
            if (!tagName) return errorDoc();
            const attrs = parseAttrs();
            if (!attrs) return errorDoc();
            skipWs();
            const selfClose = source[i] === '/' && source[i + 1] === '>';
            if (selfClose) i += 2;
            else if (source[i] === '>') i += 1;
            else return errorDoc();
            const localName = tagName.includes(':') ? tagName.split(':')[1] : tagName;
            const node = {
              nodeType: 1,
              tagName,
              localName,
              attributes: attrs,
              childNodes: [],
            };
            stack.at(-1).childNodes.push(node);
            if (!selfClose) stack.push(node);
          }
        } else {
          const next = source.indexOf('<', i);
          const text = source.slice(i, next < 0 ? len : next);
          i = next < 0 ? len : next;
          if (text) {
            stack.at(-1).childNodes.push({ nodeType: 3, nodeValue: decodeXmlEntities(text) });
          }
        }
      }
      if (stack.length !== 1) return errorDoc();
      const root = stack[0].childNodes.find((n) => n.nodeType === 1) ?? null;
      return {
        documentElement: root,
        querySelector: () => null,
      };
    }
  };
}

