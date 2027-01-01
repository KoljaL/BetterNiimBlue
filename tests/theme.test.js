import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { memoryStorage } from './helpers.js';

const script = readFileSync(new URL('../src/ui/theme.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

test('new LabelPrint palette is defined for light and dark themes', () => {
  for (const token of [
    '--lp-violet:',
    '--lp-violet-strong:',
    '--lp-violet-soft:',
    '--lp-brown:',
    '--lp-brown-dark:',
    '--lp-bg:',
    '--lp-surface:',
    '--lp-surface-muted:',
    '--lp-border:',
    '--lp-text:',
    '--lp-text-muted:',
    '--lp-text-on-accent:',
    '--lp-accent:',
    '--lp-accent-hover:',
    '--lp-focus-ring:',
    '--lp-success:',
    '--lp-warning:',
    '--lp-danger:',
    '--lp-warning-bg:',
    '--lp-danger-bg:',
    '--lp-success-bg:',
    '--lp-guide:',
    '--lp-editor-outline:',
    '--lp-editor-hint:',
    '--lp-toast-bg:',
    '--lp-toast-text:',
    '--lp-danger-toast:',
  ]) {
    assert.match(css, new RegExp(token));
  }
  assert.match(css, /:root\[data-theme='dark'\]/);
  assert.match(css, /--lp-bg:\s*#100c16/);
  assert.match(css, /--lp-surface:\s*#17121f/);
  assert.match(css, /--lp-surface-muted:\s*#221b2e/);
  assert.match(css, /--lp-toast-bg:\s*#221b2e/);
  assert.match(css, /--lp-accent:\s*#7c3fbd/);
  assert.match(css, /--lp-label-hint-text:/);
  assert.doesNotMatch(css, /@media \(prefers-color-scheme:\s*dark\)/);
});

function setup({ dark = false, stored, storage = memoryStorage(stored ? { 'bnb.theme': stored } : {}) } = {}) {
  const listeners = {};
  const button = {
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, callback) { listeners[name] = callback; },
  };
  const root = { dataset: {} };
  const preference = {
    matches: dark,
    addEventListener(name, callback) { listeners[`media:${name}`] = callback; },
  };
  const document = {
    documentElement: root,
    getElementById: () => button,
    addEventListener(name, callback) { listeners[name] = callback; },
  };
  const window = {
    matchMedia: () => preference,
    addEventListener(name, callback) { listeners[name] = callback; },
  };
  runInNewContext(script, { document, window, localStorage: storage, console });
  return { root, button, preference, listeners, storage };
}

test('theme is applied immediately and follows the browser until manually changed', () => {
  const { root, button, preference, listeners, storage } = setup({ dark: true });
  assert.equal(root.dataset.theme, 'dark');
  listeners.DOMContentLoaded();
  assert.equal(button.attributes['aria-label'], 'Hellmodus aktivieren');
  preference.matches = false;
  listeners['media:change']();
  assert.equal(root.dataset.theme, 'light');
  listeners.click();
  assert.equal(root.dataset.theme, 'dark');
  assert.equal(button.attributes['aria-label'], 'Hellmodus aktivieren');
  assert.equal(storage.getItem('bnb.theme'), 'dark');
  preference.matches = true;
  listeners['media:change']();
  preference.matches = false;
  listeners['media:change']();
  assert.equal(root.dataset.theme, 'dark');
});

test('stored choice overrides browser preference and synchronizes across tabs', () => {
  const { root, button, preference, listeners } = setup({ dark: true, stored: 'light' });
  assert.equal(root.dataset.theme, 'light');
  listeners.DOMContentLoaded();
  assert.equal(button.attributes['aria-label'], 'Dunkelmodus aktivieren');
  listeners.storage({ key: 'bnb.theme', newValue: 'dark' });
  assert.equal(root.dataset.theme, 'dark');
  preference.matches = false;
  listeners.storage({ key: 'bnb.theme', newValue: null });
  assert.equal(root.dataset.theme, 'light');
  listeners.storage({ key: 'bnb.theme', newValue: 'invalid' });
  assert.equal(root.dataset.theme, 'light');
});
