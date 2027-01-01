import { t } from '../i18n/index.js';

const PLACEHOLDER = /\{\{\s*([^{}]*?)\s*\}\}/g;
export const SYSTEM_PLACEHOLDERS = ['_nr', '_nr04', '_gesamt', '_datum', '_monat', '_jahr'];
const SYSTEM_PLACEHOLDER_SET = new Set(SYSTEM_PLACEHOLDERS);

export function findPlaceholders(text) {
  return [...String(text).matchAll(PLACEHOLDER)].map((m) => m[1]).filter(Boolean);
}

export function isSystemPlaceholder(name) {
  return SYSTEM_PLACEHOLDER_SET.has(name);
}

export function hasSystemPlaceholders(template) {
  return template.elements.some((el) => typeof el.value === 'string'
    && findPlaceholders(el.value).some(isSystemPlaceholder));
}

/** Unique placeholder names used anywhere in the template, in order of appearance. */
export function extractFields(template) {
  const fields = new Set();
  for (const el of template.elements) {
    if (typeof el.value === 'string') {
      findPlaceholders(el.value).filter((field) => !isSystemPlaceholder(field)).forEach((f) => fields.add(f));
    }
  }
  return [...fields];
}

/** Placeholder names offered by the editor, with data fields before template fields. */
export function placeholderOptions(records, template) {
  const fields = new Set();
  records.forEach((record) => Object.keys(record ?? {}).forEach((field) => fields.add(field)));
  extractFields(template).forEach((field) => fields.add(field));
  SYSTEM_PLACEHOLDERS.forEach((field) => fields.add(field));
  return [...fields];
}

function systemValues(context = {}) {
  const nr = Math.max(1, Math.trunc(Number(context.nr) || 1));
  const total = Math.max(1, Math.trunc(Number(context.total) || 1));
  const date = context.date === undefined ? new Date() : new Date(context.date);
  if (!Number.isFinite(date.getTime())) throw new RangeError(t('errors.merge.invalidSystemDate'));
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear()).padStart(4, '0');
  return {
    _nr: String(nr),
    _nr04: String(nr).padStart(4, '0'),
    _gesamt: String(total),
    _datum: `${day}.${month}.${year}`,
    _monat: `${month}/${year}`,
    _jahr: year,
  };
}

/** Expands copies and attaches the same numbering context used by previews and print jobs. */
export function createSeriesItems(items, date = new Date()) {
  const expanded = [];
  for (const item of items) {
    const copies = Math.max(1, Math.round(Number(item.copies) || 1));
    for (let copyIndex = 1; copyIndex <= copies; copyIndex += 1) {
      expanded.push({ ...item, copies: 1, copyIndex });
    }
  }
  const total = expanded.length;
  return expanded.map((item, index) => ({
    ...item,
    context: { nr: index + 1, total, date },
  }));
}

function stringify(v) {
  return typeof v === 'object' ? JSON.stringify(v) : String(v);
}

/**
 * Replaces `{{field}}`. Unknown, null or undefined fields render as "" and are reported.
 */
export function resolveValue(text, record, context) {
  const missing = [];
  const system = systemValues(context);
  const result = String(text).replace(PLACEHOLDER, (_, name) => {
    if (isSystemPlaceholder(name)) return system[name];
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
    throw new Error(t('errors.merge.invalidJson', { error: e.message }));
  }
  if (!Array.isArray(data)) throw new Error(t('errors.merge.mustBeArray'));
  data.forEach((r, i) => {
    if (r === null || typeof r !== 'object' || Array.isArray(r)) {
      throw new Error(t('errors.merge.entryNotObject', { index: i + 1 }));
    }
  });
  return data;
}
