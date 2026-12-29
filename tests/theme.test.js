import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { memoryStorage } from './helpers.js';

const script = readFileSync(new URL('../src/ui/theme.js', import.meta.url), 'utf8');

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
