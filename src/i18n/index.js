/**
 * Pure, Node-compatible i18n module for BetterNiimBlue.
 * Never accesses window, document, navigator, or localStorage at import time.
 */
import { enMessages } from './en.js';
import { deMessages } from './de.js';

export const SUPPORTED_LOCALES = Object.freeze(['en', 'de']);
export const DEFAULT_LOCALE = 'en';

export const CATALOGS = Object.freeze({
  en: enMessages,
  de: deMessages,
});

let currentLocale = DEFAULT_LOCALE;
const listeners = new Set();

/** Normalizes a BCP-47 language tag to 'de', 'en', or null. */
export function normalizeLocale(tag) {
  if (typeof tag !== 'string') return null;
  const cleaned = tag.trim().toLowerCase().replaceAll('_', '-');
  if (!cleaned) return null;
  if (cleaned === 'de' || cleaned.startsWith('de-')) return 'de';
  if (cleaned === 'en' || cleaned.startsWith('en-')) return 'en';
  return null;
}

/** Detects 'de' or 'en' from a navigator-like object; falls back to 'en'. */
export function detectBrowserLocale(nav) {
  const source = nav !== undefined ? nav : (typeof navigator !== 'undefined' ? navigator : null);
  if (!source) return DEFAULT_LOCALE;
  const candidates = [];
  if (Array.isArray(source.languages)) candidates.push(...source.languages);
  if (typeof source.language === 'string') candidates.push(source.language);
  for (const candidate of candidates) {
    if (typeof candidate !== 'string' || !candidate.trim()) continue;
    return normalizeLocale(candidate) === 'de' ? 'de' : DEFAULT_LOCALE;
  }
  return DEFAULT_LOCALE;
}

/** Resolves effective locale: explicit saved choice ('en'|'de') wins, else browser language, else 'en'. */
export function resolveLocale(storedLanguage, nav) {
  if (storedLanguage === 'en' || storedLanguage === 'de') return storedLanguage;
  return detectBrowserLocale(nav);
}

/** Returns the active locale ('en' | 'de'). */
export function getLocale() {
  return currentLocale;
}

/** Updates the active locale and notifies subscribers when it changes. */
export function setLocale(locale) {
  const next = locale === 'de' ? 'de' : DEFAULT_LOCALE;
  if (next === currentLocale) return false;
  currentLocale = next;
  for (const fn of [...listeners]) fn(currentLocale);
  return true;
}

/** Subscribes to live locale changes. Returns an unsubscribe function. */
export function onLocaleChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function lookupPath(catalog, key) {
  if (!catalog || typeof key !== 'string') return undefined;
  const parts = key.split('.');
  let node = catalog;
  for (const part of parts) {
    if (node === null || typeof node !== 'object' || !Object.hasOwn(node, part)) {
      return undefined;
    }
    node = node[part];
  }
  return node;
}

function interpolate(template, params) {
  if (!params || typeof template !== 'string') return template;
  return template.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (match, rawKey) => {
    const k = rawKey.trim();
    if (!Object.hasOwn(params, k)) return match;
    const val = params[k];
    return val === undefined || val === null ? '' : String(val);
  });
}

/**
 * Translates a dot-path key with optional {{var}} interpolation.
 * Fallback order: requested locale -> 'en' -> key.
 */
export function t(key, params, locale = currentLocale) {
  const target = locale === 'de' ? 'de' : DEFAULT_LOCALE;
  let value = lookupPath(CATALOGS[target], key);
  if (value === undefined && target !== DEFAULT_LOCALE) {
    value = lookupPath(CATALOGS[DEFAULT_LOCALE], key);
  }
  if (typeof value !== 'string') {
    return value === undefined ? key : String(value);
  }
  return interpolate(value, params);
}

/** Selects a localized plural form using Intl.PluralRules. */
export function plural(count, forms, locale = currentLocale) {
  const target = locale === 'de' ? 'de' : DEFAULT_LOCALE;
  const n = Number(count);
  let category = 'other';
  try {
    category = new Intl.PluralRules(target).select(n);
  } catch {
    category = n === 1 ? 'one' : 'other';
  }
  const template = forms?.[category] ?? forms?.other ?? forms?.one ?? '';
  return interpolate(template, { count: n });
}

/** Formats a number using Intl.NumberFormat in the active or requested locale. */
export function formatNumber(value, options = {}, locale = currentLocale) {
  const target = locale === 'de' ? 'de' : DEFAULT_LOCALE;
  return new Intl.NumberFormat(target, options).format(value);
}

/** Formats a date using Intl.DateTimeFormat in the active or requested locale. */
export function formatDate(value, options = {}, locale = currentLocale) {
  const target = locale === 'de' ? 'de' : DEFAULT_LOCALE;
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(target, options).format(date);
}

/** Flattens a nested catalog object into sorted dot-path keys (used by parity tests). */
export function flattenKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

export { enMessages, deMessages };
