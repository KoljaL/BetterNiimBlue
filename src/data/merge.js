const PLACEHOLDER = /\{\{\s*([^{}]*?)\s*\}\}/g;

export function findPlaceholders(text) {
  return [...String(text).matchAll(PLACEHOLDER)].map((m) => m[1]).filter(Boolean);
}

/** Unique placeholder names used anywhere in the template, in order of appearance. */
export function extractFields(template) {
  const fields = new Set();
  for (const el of template.elements) {
    if (typeof el.value === 'string') findPlaceholders(el.value).forEach((f) => fields.add(f));
  }
  return [...fields];
}

function stringify(v) {
  return typeof v === 'object' ? JSON.stringify(v) : String(v);
}

/**
 * Replaces `{{field}}`. Unknown, null or undefined fields render as "" and are reported.
 */
export function resolveValue(text, record) {
  const missing = [];
  const result = String(text).replace(PLACEHOLDER, (_, name) => {
    const v = name && record && Object.hasOwn(record, name) ? record[name] : undefined;
    if (v === undefined || v === null) {
      missing.push(name);
      return '';
    }
    return stringify(v);
  });
  return { text: result, missing };
}

/** Parses a JSON array of flat record objects. */
export function parseJsonRecords(text) {
  let data;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new Error(`Kein gültiges JSON: ${e.message}`);
  }
  if (!Array.isArray(data)) throw new Error('Datensätze müssen ein JSON-Array sein');
  data.forEach((r, i) => {
    if (r === null || typeof r !== 'object' || Array.isArray(r)) {
      throw new Error(`Eintrag ${i + 1} ist kein Objekt`);
    }
  });
  return data;
}
