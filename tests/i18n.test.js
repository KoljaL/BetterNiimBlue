import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { enMessages } from '../src/i18n/en.js';
import { deMessages } from '../src/i18n/de.js';
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  detectBrowserLocale,
  formatNumber,
  getLocale,
  normalizeLocale,
  plural,
  resolveLocale,
  setLocale,
  t,
} from '../src/i18n/index.js';
import { HELP_ACTIONS, getHelpActionLabel, getHelpSections, helpMarkdown } from '../src/data/helpContent.js';
import { BUILT_IN_TEMPLATES, getTemplateName } from '../src/data/templates.js';
import { SYMBOL_LIBRARY, getSymbolKeywords, getSymbolName, searchSymbols } from '../src/data/symbols.js';
import { normalizeSettings, SAMPLE_RECORDS } from '../src/state.js';
import { WARNING_KEYS, WARNING_LABELS, getWarningLabel } from '../src/render/scene.js';
import { parseJsonRecords } from '../src/data/merge.js';
import { parseCsv } from '../src/data/csvImport.js';
import { parseTemplateJson } from '../src/model/schema.js';
import { encodeCode128 } from '../src/render/code128.js';
import { initTooltips, tooltipText } from '../src/ui/tooltips.js';

function flattenKeys(obj, prefix = '', out = new Map()) {
  for (const [key, value] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      flattenKeys(value, full, out);
    } else {
      out.set(full, value);
    }
  }
  return out;
}

function placeholders(str) {
  return [...String(str).matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
}

test('social metadata has usable descriptions and a correctly sized local preview', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const meta = (key) => html.match(new RegExp(`<meta (?:name|property)="${key}" content="([^"]+)"`))?.[1];
  assert.equal(meta('description'), enMessages.meta.description);
  assert.equal(meta('og:title'), enMessages.meta.title);
  assert.equal(meta('twitter:title'), enMessages.meta.title);
  assert.equal(meta('og:description'), meta('description'));
  assert.equal(meta('twitter:description'), meta('description'));
  assert.equal(meta('og:site_name'), 'BetterNiimBlue');
  assert.equal(meta('twitter:card'), 'summary_large_image');
  assert.equal(meta('twitter:image'), meta('og:image'));
  assert.ok(meta('og:image:alt'));
  assert.ok(meta('twitter:image:alt'));
  assert.ok(meta('description').length >= 120 && meta('description').length <= 125);
  assert.ok(deMessages.meta.description.length >= 120 && deMessages.meta.description.length <= 160);
  const image = new URL(meta('og:image'));
  assert.equal(image.protocol, 'https:');
  assert.equal(image.pathname, '/BetterNiimBlue/img/social-preview.png');
  const png = readFileSync(new URL('../img/social-preview.png', import.meta.url));
  assert.equal(png.subarray(1, 4).toString('ascii'), 'PNG');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});

test('locale detection and resolution follow binding rules', () => {
  assert.equal(DEFAULT_LOCALE, 'en');
  assert.deepEqual(SUPPORTED_LOCALES, ['en', 'de']);
  assert.equal(normalizeLocale('de-DE'), 'de');
  assert.equal(normalizeLocale('DE-at'), 'de');
  assert.equal(normalizeLocale('en-US'), 'en');
  assert.equal(normalizeLocale('fr-FR'), null);
  assert.equal(normalizeLocale(''), null);
  assert.equal(normalizeLocale(null), null);

  assert.equal(detectBrowserLocale({ language: 'de' }), 'de');
  assert.equal(detectBrowserLocale({ language: 'de-DE' }), 'de');
  assert.equal(detectBrowserLocale({ language: 'de-AT' }), 'de');
  assert.equal(detectBrowserLocale({ languages: ['fr-FR', 'de-CH'] }), 'en');
  assert.equal(detectBrowserLocale({ languages: ['de-CH', 'en-US'] }), 'de');
  assert.equal(detectBrowserLocale({ language: 'en-US' }), 'en');
  assert.equal(detectBrowserLocale({ language: 'fr' }), 'en');
  assert.equal(detectBrowserLocale({}), 'en');
  assert.equal(detectBrowserLocale(undefined), 'en');

  // Saved user override wins over browser language
  assert.equal(resolveLocale('de', { language: 'en-US' }), 'de');
  assert.equal(resolveLocale('en', { language: 'de-DE' }), 'en');
  // Null follows browser language dynamically
  assert.equal(resolveLocale(null, { language: 'de-DE' }), 'de');
  assert.equal(resolveLocale(undefined, { language: 'de-AT' }), 'de');
  assert.equal(resolveLocale(null, { language: 'fr-FR' }), 'en');
  assert.equal(resolveLocale(null, {}), 'en');
});

test('normalizeSettings preserves null, en, de and resets invalid language values to null', () => {
  assert.equal(normalizeSettings({}).language, null);
  assert.equal(normalizeSettings({ language: null }).language, null);
  assert.equal(normalizeSettings({ language: 'en' }).language, 'en');
  assert.equal(normalizeSettings({ language: 'de' }).language, 'de');
  assert.equal(normalizeSettings({ language: 'fr' }).language, null);
  assert.equal(normalizeSettings({ language: 42 }).language, null);
});

test('en and de catalogs have exact key parity, clean interpolation tokens, and matching placeholders', () => {
  const en = flattenKeys(enMessages);
  const de = flattenKeys(deMessages);
  const missingInDe = [...en.keys()].filter((k) => !de.has(k));
  const missingInEn = [...de.keys()].filter((k) => !en.has(k));
  assert.deepEqual(missingInDe, [], `Missing in de: ${missingInDe.join(', ')}`);
  assert.deepEqual(missingInEn, [], `Missing in en: ${missingInEn.join(', ')}`);

  // Keys showing literal example placeholder names rather than runtime interpolation params.
  const literalPlaceholderKeys = new Set(['inspector.singlePlaceholderHelp']);
  for (const [key, enVal] of en.entries()) {
    const deVal = de.get(key);
    assert.equal(typeof enVal, 'string', `en:${key} must be string`);
    assert.equal(typeof deVal, 'string', `de:${key} must be string`);
    assert.doesNotMatch(enVal, /\{\{\{\{/, `Broken braces in en:${key}`);
    assert.doesNotMatch(deVal, /\{\{\{\{/, `Broken braces in de:${key}`);
    if (!literalPlaceholderKeys.has(key)) {
      assert.deepEqual(placeholders(deVal), placeholders(enVal), `Placeholder mismatch at ${key}`);
    }
  }
});

test('interpolation, fallback, plural and formatNumber work in Node', () => {
  assert.equal(t('header.new', {}, 'en'), 'New ▾');
  assert.equal(t('header.new', {}, 'de'), 'Neu ▾');
  assert.equal(t('meta.commitStand', { stand: '2027-01-01' }, 'en'), 'Updated: 2027-01-01');
  assert.equal(t('meta.commitStand', { stand: '2027-01-01' }, 'de'), 'Stand: 2027-01-01');
  assert.equal(t('missing.nonexistent.key', {}, 'de'), 'missing.nonexistent.key');
  assert.equal(plural(1, { one: 'item', other: 'items' }, 'en'), 'item');
  assert.equal(plural(2, { one: 'item', other: 'items' }, 'en'), 'items');
  assert.match(formatNumber(1234.5, {}, 'en'), /1,234\.5/);
  assert.match(formatNumber(1234.5, {}, 'de'), /1\.234,5/);
});

test('index.html uses English static defaults and valid data-i18n keys', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<title>BetterNiimBlue – NIIMBOT Label Editor<\/title>/);
  assert.match(html, /<select id="language-setting"/);
  assert.match(html, /value="system"/);
  assert.match(html, /value="en"/);
  assert.match(html, /value="de"/);

  const en = flattenKeys(enMessages);
  const de = flattenKeys(deMessages);
  for (const match of html.matchAll(/data-i18n(?:-aria-label|-title|-placeholder)?="([^"]+)"/g)) {
    const key = match[1];
    assert.ok(en.has(key), `Missing HTML key in en: ${key}`);
    assert.ok(de.has(key), `Missing HTML key in de: ${key}`);
  }
});

test('help actions resolve in both languages, match catalog keys, and helpMarkdown runs in Node', () => {
  const en = flattenKeys(enMessages);
  const de = flattenKeys(deMessages);
  for (const [id, entry] of Object.entries(HELP_ACTIONS)) {
    assert.ok(en.has(entry.key), `HELP_ACTIONS.${id} missing in en: ${entry.key}`);
    assert.ok(de.has(entry.key), `HELP_ACTIONS.${id} missing in de: ${entry.key}`);
    assert.ok(entry.selector, `HELP_ACTIONS.${id} missing selector`);
    assert.ok(getHelpActionLabel(id, 'en').length > 0);
    assert.ok(getHelpActionLabel(id, 'de').length > 0);
  }
  const enSections = getHelpSections('en');
  const deSections = getHelpSections('de');
  assert.deepEqual(enSections.map((s) => s.id), deSections.map((s) => s.id));
  assert.match(helpMarkdown('en'), /JSON-Import\.md/);
  assert.match(helpMarkdown('de'), /JSON-Import\.de\.md/);
  assert.doesNotMatch(helpMarkdown('de'), /Vorlage auswählen/);
  assert.doesNotMatch(helpMarkdown('en'), /Vorlage auswählen/);
});

test('initTooltips refresh() updates already-annotated elements after title removal without text dependency', () => {
  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;
  const originalObserver = globalThis.MutationObserver;
  const listeners = {};
  const attrs = new Map();
  const node = {
    id: 'rulers',
    tagName: 'INPUT',
    type: 'checkbox',
    dataset: { tooltipKey: 'controls.rulers' },
    name: '',
    textContent: '',
    isConnected: true,
    classList: { contains: () => false, add() {}, remove() {} },
    matches: (sel) => sel.includes('input'),
    getAttribute: (k) => attrs.get(k) ?? null,
    setAttribute: (k, v) => attrs.set(k, String(v)),
    removeAttribute: (k) => attrs.delete(k),
    getBoundingClientRect: () => ({ left: 10, top: 10, right: 30, bottom: 30, width: 20, height: 20 }),
  };
  attrs.set('title', 'Old title');

  const tipAttrs = new Map();
  const tip = {
    id: '',
    className: '',
    hidden: true,
    textContent: '',
    style: {},
    classList: { add() {}, remove() {} },
    setAttribute: (k, v) => tipAttrs.set(k, String(v)),
    getBoundingClientRect: () => ({ width: 100, height: 24 }),
  };
  const body = {
    append() {},
    querySelectorAll: () => [node],
    matches: () => false,
  };
  globalThis.document = {
    body,
    documentElement: { dataset: { theme: 'light' }, clientWidth: 1000, clientHeight: 800 },
    createElement: () => tip,
    addEventListener: (name, fn) => { listeners[name] = fn; },
    removeEventListener: (name) => { delete listeners[name]; },
  };
  globalThis.window = {
    innerWidth: 1000,
    innerHeight: 800,
    addEventListener: (name, fn) => { listeners[`win:${name}`] = fn; },
    removeEventListener: (name) => { delete listeners[`win:${name}`]; },
  };
  globalThis.MutationObserver = class {
    observe() {}
    disconnect() {}
  };
  try {
    setLocale('en');
    const api = initTooltips({ state: { settings: { tooltipsEnabled: true, tooltipDelayMs: 0 } }, subscribe: () => () => {} });
    api.annotate(body, 'en');
    assert.equal(attrs.get('title'), undefined);
    const enTip = attrs.get('data-tooltip');
    assert.match(enTip, /millimeter rulers/i);

    setLocale('de');
    const deTip = attrs.get('data-tooltip');
    assert.match(deTip, /Millimeter-Lineale/);
    assert.notEqual(deTip, enTip);
    assert.equal(tooltipText(node, 'en'), enTip);
    api.destroy();
  } finally {
    globalThis.document = originalDocument;
    globalThis.window = originalWindow;
    globalThis.MutationObserver = originalObserver;
    setLocale('en');
  }
});

test('built-in template names, sample data, symbols, warnings and errors are localized properly', () => {
  for (const entry of BUILT_IN_TEMPLATES) {
    const enName = getTemplateName(entry, 'en');
    const deName = getTemplateName(entry, 'de');
    assert.ok(enName.length > 0, entry.id);
    assert.ok(deName.length > 0, entry.id);
    assert.notEqual(entry.id, '');
  }
  assert.deepEqual(SAMPLE_RECORDS, [{ titel: 'M3 × 12 Zylinderschraube', nr: 'A-01' }]);

  for (const sym of SYMBOL_LIBRARY) {
    assert.ok(getSymbolName(sym, 'en').length > 0, sym.id);
    assert.ok(getSymbolName(sym, 'de').length > 0, sym.id);
    assert.ok(getSymbolKeywords(sym, 'en').length > 0, sym.id);
    assert.ok(getSymbolKeywords(sym, 'de').length > 0, sym.id);
  }
  assert.ok(searchSymbols('warning', 'en').length >= 1);
  assert.ok(searchSymbols('warnung', 'de').length >= 1);

  for (const code of Object.keys(WARNING_KEYS)) {
    assert.ok(getWarningLabel(code, 'en').length > 0);
    assert.ok(getWarningLabel(code, 'de').length > 0);
  }
  setLocale('de');
  assert.equal(WARNING_LABELS.overflow, getWarningLabel('overflow', 'de'));
  assert.throws(() => parseJsonRecords('{}'), /Array/);
  assert.throws(() => parseCsv('a,"b', ','), /nicht geschlossen/);
  assert.throws(() => parseTemplateJson('{'), /Kein gültiges JSON/);
  assert.throws(() => encodeCode128(''), /leer/);

  setLocale('en');
  assert.equal(getLocale(), 'en');
  assert.equal(WARNING_LABELS.overflow, getWarningLabel('overflow', 'en'));
  assert.throws(() => parseJsonRecords('{}'), /array/i);
  assert.throws(() => parseCsv('a,"b', ','), /unclosed/i);
  assert.throws(() => parseTemplateJson('{'), /Invalid JSON/i);
  assert.throws(() => encodeCode128(''), /empty/i);
});
