/** Strict SVG sanitizer and importer using DOMParser with an explicit allowlist. */

export const MAX_SVG_BYTES = 2 * 1024 * 1024;
export const MAX_SVG_CHARS = 100_000;
export const MAX_SVG_VIEWBOX = 5_000;
export const MAX_SVG_ELEMENTS = 1_500;
export const SVG_RASTER_MAX_PX = 600;

const ALLOWED_ELEMENTS = new Set([
  'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
  'defs', 'clipPath', 'use',
]);

const FORBIDDEN_HINTS = {
  script: 'Skript-Elemente (<script>) sind in SVG-Dateien nicht erlaubt.',
  foreignobject: '<foreignObject> ist in SVG-Dateien nicht erlaubt.',
  iframe: '<iframe> ist in SVG-Dateien nicht erlaubt.',
  object: '<object> ist in SVG-Dateien nicht erlaubt.',
  embed: '<embed> ist in SVG-Dateien nicht erlaubt.',
  style: 'Eingebettete <style>-Blöcke sind nicht erlaubt. Verwende einfache fill-/stroke-Attribute.',
  text: 'SVG enthält <text>. Bitte Texte vor dem Import in Pfade umwandeln.',
  tspan: 'SVG enthält <tspan>. Bitte Texte vor dem Import in Pfade umwandeln.',
  image: 'Eingebettete Rasterbilder (<image>) sind nicht erlaubt. Nur Vektor-SVG wird unterstützt.',
  filter: 'SVG-Filter (<filter>) sind nicht erlaubt.',
  animate: 'SVG-Animationen sind nicht erlaubt.',
  animatetransform: 'SVG-Animationen sind nicht erlaubt.',
  animatemotion: 'SVG-Animationen sind nicht erlaubt.',
  set: 'SVG-Animationen (<set>) sind nicht erlaubt.',
  a: 'Links (<a>) sind in SVG-Dateien nicht erlaubt.',
};

const COMMON_ATTRS = new Set([
  'id', 'transform',
  'fill', 'fill-opacity', 'fill-rule',
  'stroke', 'stroke-opacity', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
  'stroke-miterlimit', 'stroke-dasharray', 'stroke-dashoffset',
  'opacity', 'clip-path', 'clip-rule', 'vector-effect',
]);

const ELEMENT_ATTRS = {
  svg: new Set([...COMMON_ATTRS, 'viewBox', 'width', 'height', 'xmlns', 'preserveAspectRatio']),
  g: COMMON_ATTRS,
  defs: new Set(['id']),
  clipPath: new Set(['id', 'clipPathUnits', 'transform']),
  path: new Set([...COMMON_ATTRS, 'd']),
  rect: new Set([...COMMON_ATTRS, 'x', 'y', 'width', 'height', 'rx', 'ry']),
  circle: new Set([...COMMON_ATTRS, 'cx', 'cy', 'r']),
  ellipse: new Set([...COMMON_ATTRS, 'cx', 'cy', 'rx', 'ry']),
  line: new Set([...COMMON_ATTRS, 'x1', 'y1', 'x2', 'y2']),
  polyline: new Set([...COMMON_ATTRS, 'points']),
  polygon: new Set([...COMMON_ATTRS, 'points']),
  use: new Set([...COMMON_ATTRS, 'href', 'xlink:href', 'x', 'y', 'width', 'height']),
};

const ALLOWED_TRANSFORM_FNS = new Set(['translate', 'scale', 'rotate']);
const UNSAFE_VALUE_PATTERN = /javascript:|vbscript:|data:|https?:|@import|expression\s*\(|<!--/i;
const SAFE_COLOR_PATTERN = /^(?:none|currentColor|transparent|#[0-9a-fA-F]{3,8}|rgb\(\s*\d{1,3}%?\s*,\s*\d{1,3}%?\s*,\s*\d{1,3}%?\s*\)|rgba\(\s*\d{1,3}%?\s*,\s*\d{1,3}%?\s*,\s*\d{1,3}%?\s*,\s*(?:0|1|0?\.\d+)\s*\)|[a-zA-Z]{3,24})$/;
const LOCAL_URL_PATTERN = /^url\(\s*#([A-Za-z_][A-Za-z0-9_.:-]*)\s*\)$/;
const LOCAL_ID_REF_PATTERN = /^#([A-Za-z_][A-Za-z0-9_.:-]*)$/;
const SIMPLE_LENGTH_PATTERN = /^-?\d+(?:\.\d+)?(?:px|pt|mm|cm|in)?$/;

export class SvgImportError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SvgImportError';
  }
}

function escapeAttr(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function parseNumericLength(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(px|mm|cm|in|pt)?$/i.exec(trimmed);
  if (!match) return null;
  const num = Number(match[1]);
  if (!Number.isFinite(num)) return null;
  const unit = (match[2] || '').toLowerCase();
  if (unit === 'mm') return num * (96 / 25.4);
  if (unit === 'cm') return num * (96 / 2.54);
  if (unit === 'in') return num * 96;
  if (unit === 'pt') return num * (96 / 72);
  return num;
}

function parseViewBox(raw) {
  if (typeof raw !== 'string') return null;
  const parts = raw.trim().split(/[\s,]+/).map(Number);
  if (parts.length !== 4 || !parts.every(Number.isFinite)) return null;
  const [minX, minY, width, height] = parts;
  if (width <= 0 || height <= 0) {
    throw new SvgImportError('Ungültige SVG-viewBox: Breite und Höhe müssen größer als 0 sein.');
  }
  if (width > MAX_SVG_VIEWBOX || height > MAX_SVG_VIEWBOX) {
    throw new SvgImportError(`SVG-viewBox überschreitet das Limit von ${MAX_SVG_VIEWBOX} Einheiten pro Achse.`);
  }
  return { minX, minY, width, height };
}

function validateTransform(value) {
  const trimmed = value.trim();
  if (!trimmed) return '';
  let rest = trimmed;
  const fnRe = /^([a-zA-Z]+)\s*\(([^()]*)\)\s*,?\s*/;
  while (rest.length) {
    const match = fnRe.exec(rest);
    if (!match) {
      throw new SvgImportError(`Nicht unterstütztes transform-Attribut: „${value}“. Erlaubt sind translate, scale und rotate.`);
    }
    const fn = match[1];
    const argsRaw = match[2].trim();
    if (!ALLOWED_TRANSFORM_FNS.has(fn)) {
      throw new SvgImportError(`Nicht unterstützte SVG-Transformation „${fn}()“. Erlaubt sind nur translate, scale und rotate.`);
    }
    if (!argsRaw) {
      throw new SvgImportError(`Leere Argumentliste in transform="${fn}()".`);
    }
    const args = argsRaw.split(/[\s,]+/).map(Number);
    if (!args.every(Number.isFinite)) {
      throw new SvgImportError(`Ungültige Zahlen in transform="${fn}(${argsRaw})".`);
    }
    if ((fn === 'translate' || fn === 'scale') && (args.length < 1 || args.length > 2)) {
      throw new SvgImportError(`transform="${fn}(…)" erwartet 1 oder 2 Zahlen.`);
    }
    if (fn === 'rotate' && args.length !== 1 && args.length !== 3) {
      throw new SvgImportError('transform="rotate(…)" erwartet 1 oder 3 Zahlen.');
    }
    rest = rest.slice(match[0].length);
  }
  return trimmed;
}

function elementAttributes(node) {
  if (!node.attributes) return [];
  return Array.from(node.attributes, (attr) => ({
    name: attr.name,
    value: String(attr.value ?? ''),
  }));
}

function elementChildren(node) {
  if (!node.childNodes) return [];
  const result = [];
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === 1) result.push(child);
    else if (child.nodeType === 3 && String(child.nodeValue ?? '').trim() !== '') {
      throw new SvgImportError('SVG enthält unerwarteten Textinhalt. Bitte Texte in Pfade umwandeln.');
    }
  }
  return result;
}

function findTagName(node) {
  return String(node.localName || node.tagName || '').replace(/^[^:]+:/, '');
}

function byteLength(text) {
  if (typeof TextEncoder === 'function') return new TextEncoder().encode(text).byteLength;
  return text.length;
}

function normalizeAttrName(name) {
  if (name === 'viewbox') return 'viewBox';
  if (name === 'preserveaspectratio') return 'preserveAspectRatio';
  if (name === 'clippathunits') return 'clipPathUnits';
  return name;
}

function normalizeTagName(raw) {
  if (raw === 'clippath') return 'clipPath';
  return raw;
}

function checkAttribute(tag, rawName, rawValue, localRefs) {
  const name = normalizeAttrName(rawName);
  const lowerName = name.toLowerCase();
  if (lowerName.startsWith('on')) {
    throw new SvgImportError(`Ereignisattribut „${rawName}“ ist in SVG-Dateien nicht erlaubt.`);
  }
  if (lowerName === 'style') {
    throw new SvgImportError('Inline-style-Attribute sind nicht erlaubt. Verwende direkte fill-/stroke-Attribute.');
  }
  if (lowerName.startsWith('xmlns:')) {
    if (lowerName === 'xmlns:xlink' && rawValue === 'http://www.w3.org/1999/xlink') {
      return null;
    }
    throw new SvgImportError(`Nicht erlaubter XML-Namespace „${rawName}“.`);
  }
  if (name === 'xmlns') {
    if (tag === 'svg' && rawValue === 'http://www.w3.org/2000/svg') return ['xmlns', rawValue];
    throw new SvgImportError(`Nicht erlaubter xmlns-Wert „${rawValue}“.`);
  }

  const allowed = ELEMENT_ATTRS[tag];
  if (!allowed || !allowed.has(name)) {
    throw new SvgImportError(`Attribut „${rawName}“ ist auf <${tag}> nicht erlaubt.`);
  }

  const value = rawValue.trim();
  if (UNSAFE_VALUE_PATTERN.test(value)) {
    throw new SvgImportError(`Unsicherer Verweis oder Ausdruck in ${rawName}="${value}".`);
  }

  if (name === 'transform') return [name, validateTransform(value)];
  if (name === 'href' || name === 'xlink:href') {
    const match = LOCAL_ID_REF_PATTERN.exec(value);
    if (!match) {
      throw new SvgImportError(`Externe oder ungültige Referenz in ${rawName}="${value}". Nur lokale #id-Verweise sind erlaubt.`);
    }
    localRefs.uses.push(match[1]);
    return ['href', value];
  }
  if (name === 'clip-path') {
    if (value === 'none') return [name, value];
    const match = LOCAL_URL_PATTERN.exec(value);
    if (!match) {
      throw new SvgImportError(`Ungültiger clip-path „${value}“. Nur lokale url(#id)-Verweise sind erlaubt.`);
    }
    localRefs.clips.push(match[1]);
    return [name, `url(#${match[1]})`];
  }
  if (name === 'fill' || name === 'stroke') {
    if (!SAFE_COLOR_PATTERN.test(value)) {
      throw new SvgImportError(`Nicht unterstützter Farbwert ${name}="${value}".`);
    }
    return [name, value];
  }
  if (name === 'opacity' || name === 'fill-opacity' || name === 'stroke-opacity') {
    const num = Number(value);
    if (!Number.isFinite(num) || num < 0 || num > 1) {
      throw new SvgImportError(`Ungültiger Wert für ${name}="${value}" (erwartet 0..1).`);
    }
    return [name, String(num)];
  }
  if (name === 'stroke-width' || name === 'stroke-miterlimit' || name === 'stroke-dashoffset') {
    if (!SIMPLE_LENGTH_PATTERN.test(value)) {
      throw new SvgImportError(`Ungültiger Wert für ${name}="${value}".`);
    }
    return [name, value];
  }
  if (name === 'id') {
    if (!/^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(value)) {
      throw new SvgImportError(`Ungültige SVG-id „${value}“.`);
    }
    localRefs.ids.set(value, tag);
    return [name, value];
  }
  return [name, value];
}

function serializeNode(node, isRoot, state, localRefs) {
  const rawTag = findTagName(node);
  const tag = normalizeTagName(rawTag);
  const lowerTag = rawTag.toLowerCase();

  if (!ALLOWED_ELEMENTS.has(tag)) {
    if (lowerTag.startsWith('fe')) {
      throw new SvgImportError(`SVG-Filterelement <${rawTag}> ist nicht erlaubt.`);
    }
    const hint = FORBIDDEN_HINTS[lowerTag];
    throw new SvgImportError(hint ?? `Nicht unterstütztes SVG-Element <${rawTag}>.`);
  }
  if (isRoot && tag !== 'svg') {
    throw new SvgImportError('Die Wurzel der Datei muss ein <svg>-Element sein.');
  }
  if (!isRoot && tag === 'svg') {
    throw new SvgImportError('Verschachtelte <svg>-Elemente werden nicht unterstützt.');
  }

  state.count += 1;
  if (state.count > MAX_SVG_ELEMENTS) {
    throw new SvgImportError(`SVG enthält mehr als ${MAX_SVG_ELEMENTS} Elemente.`);
  }

  const attrs = [];
  for (const { name, value } of elementAttributes(node)) {
    const checked = checkAttribute(tag, name, value, localRefs);
    if (checked) attrs.push(checked);
  }

  const children = elementChildren(node).map((child) => serializeNode(child, false, state, localRefs));
  return { tag, attrs, children };
}

function stringifyTree(node) {
  const attrStr = node.attrs.map(([k, v]) => ` ${k}="${escapeAttr(v)}"`).join('');
  if (!node.children.length) return `<${node.tag}${attrStr}/>`;
  return `<${node.tag}${attrStr}>${node.children.map(stringifyTree).join('')}</${node.tag}>`;
}

function getAttr(node, name) {
  const found = node.attrs.find(([k]) => k === name);
  return found ? found[1] : null;
}

function setAttr(node, name, value) {
  const idx = node.attrs.findIndex(([k]) => k === name);
  if (idx >= 0) node.attrs[idx] = [name, value];
  else node.attrs.push([name, value]);
}

function validateReferences(localRefs, rootNode) {
  for (const clipId of localRefs.clips) {
    if (localRefs.ids.get(clipId) !== 'clipPath') {
      throw new SvgImportError(`clip-path="url(#${clipId})" verweist nicht auf ein lokales <clipPath>-Element.`);
    }
  }
  for (const useId of localRefs.uses) {
    if (!localRefs.ids.has(useId)) {
      throw new SvgImportError(`<use href="#${useId}"> verweist auf eine fehlende lokale ID.`);
    }
  }
  // Detect cyclic <use> chains.
  const useEdges = new Map();
  const walk = (node, currentId = null) => {
    const id = getAttr(node, 'id') || currentId;
    if (node.tag === 'use') {
      const ref = getAttr(node, 'href')?.slice(1);
      if (id && ref) {
        if (!useEdges.has(id)) useEdges.set(id, []);
        useEdges.get(id).push(ref);
        if (id === ref) throw new SvgImportError(`Zyklische <use>-Referenz auf #${ref}.`);
      }
    }
    node.children.forEach((child) => walk(child, id));
  };
  walk(rootNode);
  const visiting = new Set();
  const visited = new Set();
  const visit = (id) => {
    if (visiting.has(id)) throw new SvgImportError(`Zyklische <use>-Referenz erkannt (#${id}).`);
    if (visited.has(id)) return;
    visiting.add(id);
    for (const next of useEdges.get(id) ?? []) visit(next);
    visiting.delete(id);
    visited.add(id);
  };
  for (const id of useEdges.keys()) visit(id);
}

/**
 * Checks whether a filename/MIME type belongs to a supported SVG import.
 * Rejects raster formats and unknown extensions explicitly.
 */
export function isSvgFile(file) {
  const name = String(file?.name ?? '');
  const type = String(file?.type ?? '').toLowerCase();
  if (/\.(png|jpe?g|gif|webp|bmp|tiff?)$/i.test(name)) return false;
  if (type.startsWith('image/') && type !== 'image/svg+xml') return false;
  return /\.svg$/i.test(name) || type === 'image/svg+xml';
}

/**
 * Sanitizes an SVG string via DOMParser and returns normalized SVG markup + viewBox.
 * Throws SvgImportError with a clear German message on any invalid or unsafe input.
 */
export function sanitizeSvg(raw, { parser = null } = {}) {
  if (typeof raw !== 'string') {
    throw new SvgImportError('SVG-Inhalt muss ein Textstring sein.');
  }
  const trimmed = raw.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    throw new SvgImportError('Die SVG-Datei ist leer.');
  }
  if (byteLength(trimmed) > MAX_SVG_BYTES) {
    throw new SvgImportError('SVG-Datei ist größer als das Limit von 2 MB.');
  }
  if (trimmed.length > MAX_SVG_CHARS) {
    throw new SvgImportError(`SVG-Datei überschreitet das Limit von ${MAX_SVG_CHARS.toLocaleString('de-DE')} Zeichen.`);
  }
  if (/<!DOCTYPE|<!ENTITY/i.test(trimmed)) {
    throw new SvgImportError('DOCTYPE- und ENTITY-Deklarationen sind in SVG-Dateien nicht erlaubt.');
  }
  if (/<\?xml-stylesheet/i.test(trimmed)) {
    throw new SvgImportError('Externe XML-Stylesheets sind in SVG-Dateien nicht erlaubt.');
  }

  const ParserCtor = parser ?? globalThis.DOMParser;
  if (typeof ParserCtor !== 'function') {
    throw new SvgImportError('DOMParser ist in dieser Umgebung nicht verfügbar.');
  }
  const doc = new ParserCtor().parseFromString(trimmed, 'image/svg+xml');
  if (doc.querySelector?.('parsererror')) {
    throw new SvgImportError('Die SVG-Datei enthält ungültiges XML.');
  }
  const root = doc.documentElement;
  if (!root || findTagName(root).toLowerCase() !== 'svg') {
    throw new SvgImportError('Die Datei enthält kein gültiges <svg>-Wurzelelement.');
  }

  const state = { count: 0 };
  const localRefs = { ids: new Map(), uses: [], clips: [] };
  const tree = serializeNode(root, true, state, localRefs);
  validateReferences(localRefs, tree);

  let viewBox = null;
  const rawViewBox = getAttr(tree, 'viewBox');
  if (rawViewBox !== null) {
    viewBox = parseViewBox(rawViewBox);
  } else {
    const w = parseNumericLength(getAttr(tree, 'width'));
    const h = parseNumericLength(getAttr(tree, 'height'));
    if (w && h && w > 0 && h > 0) {
      if (w > MAX_SVG_VIEWBOX || h > MAX_SVG_VIEWBOX) {
        throw new SvgImportError(`SVG-Abmessungen überschreiten das Limit von ${MAX_SVG_VIEWBOX} Einheiten pro Achse.`);
      }
      viewBox = { minX: 0, minY: 0, width: w, height: h };
    }
  }
  if (!viewBox) {
    throw new SvgImportError('SVG benötigt eine gültige viewBox oder numerische width-/height-Attribute.');
  }

  setAttr(tree, 'xmlns', 'http://www.w3.org/2000/svg');
  setAttr(tree, 'viewBox', `${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}`);
  if (!getAttr(tree, 'preserveAspectRatio')) {
    setAttr(tree, 'preserveAspectRatio', 'xMidYMid meet');
  }

  return {
    svgData: stringifyTree(tree),
    viewBox,
    elementCount: state.count,
  };
}
