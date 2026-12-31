import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { initPwa, isStandalone, fallbackInstallHint } from '../src/ui/pwa.js';

function fakePwa({ standalone = false, secure = true, supported = true, ios = false } = {}) {
  const listeners = {};
  const button = { hidden: false, addEventListener(name, callback) { listeners[`button:${name}`] = callback; } };
  const document = {
    baseURI: 'https://example.test/subdir/',
    getElementById: (id) => id === 'pwa-install' ? button : null,
  };
  const media = {
    matches: standalone,
    addEventListener(name, callback) { listeners[`media:${name}`] = callback; },
  };
  const window = {
    isSecureContext: secure,
    matchMedia: () => media,
    addEventListener(name, callback) { listeners[name] = callback; },
  };
  const registration = { catch: (callback) => callback };
  const navigator = {
    standalone: ios,
    userAgent: ios ? 'Mozilla/5.0 (iPhone)' : 'Mozilla/5.0 Chrome',
    serviceWorker: supported ? { register: () => Promise.resolve(registration) } : undefined,
  };
  const messages = [];
  initPwa({ window, document, navigator, toast: (message, type) => messages.push({ message, type }) });
  return { listeners, button, navigator, window, messages };
}

test('PWA standalone detection and fallback hints', () => {
  assert.equal(isStandalone({ window: { matchMedia: () => ({ matches: true }) }, navigator: {} }), true);
  assert.equal(isStandalone({ window: { matchMedia: () => ({ matches: false }) }, navigator: { standalone: true } }), true);
  assert.match(fallbackInstallHint({ userAgent: 'Mozilla/5.0 (iPhone)' }), /Teilen/);
  assert.match(fallbackInstallHint({ userAgent: 'Mozilla/5.0 Macintosh' }), /App installieren/);
});

test('PWA install button hides in standalone mode and fallback remains honest', async () => {
  const standalone = fakePwa({ standalone: true });
  assert.equal(standalone.button.hidden, true);

  const browser = fakePwa();
  await browser.listeners['button:click']();
  assert.match(browser.messages[0].message, /Browsermenü|Teilen|Startbildschirm/);
});

test('PWA native prompt is only used by button click and protects against double click', async () => {
  const setup = fakePwa();
  let promptCalls = 0;
  let resolveChoice;
  const choice = new Promise((resolve) => { resolveChoice = resolve; });
  setup.listeners.beforeinstallprompt({
    preventDefault() {},
    prompt: async () => { promptCalls++; },
    userChoice: choice,
  });
  const firstClick = setup.listeners['button:click']();
  await setup.listeners['button:click']();
  resolveChoice({ outcome: 'accepted' });
  await firstClick;
  assert.equal(promptCalls, 1);
});

test('PWA manifest and icon files use relative subdirectory-safe URLs', () => {
  const manifest = JSON.parse(readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
  assert.equal(manifest.name, 'BetterNiimBlue');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.background_color, '#4A2270');
  const any = manifest.icons.filter((icon) => icon.purpose === 'any');
  const maskable = manifest.icons.filter((icon) => icon.purpose === 'maskable');
  assert.ok(any.length >= 2);
  assert.ok(maskable.length >= 2);
  assert.ok(maskable.every((icon) => icon.src.includes('maskable')));
  for (const icon of manifest.icons) {
    assert.doesNotMatch(icon.src, /^https?:/);
  }
  for (const file of [
    'app-icon-192.png',
    'app-icon-512.png',
    'app-icon-maskable-512.png',
    'apple-touch-icon.png',
  ]) {
    assert.ok(statSync(new URL(`../img/icons/${file}`, import.meta.url)).size > 100);
  }
});

function pngSize(file) {
  const data = readFileSync(file);
  assert.equal(data.subarray(1, 4).toString('ascii'), 'PNG');
  return [data.readUInt32BE(16), data.readUInt32BE(20)];
}

test('PWA PNG dimensions and ICO container are valid', () => {
  assert.deepEqual(pngSize(new URL('../img/icons/app-icon-192.png', import.meta.url)), [192, 192]);
  assert.deepEqual(pngSize(new URL('../img/icons/app-icon-512.png', import.meta.url)), [512, 512]);
  assert.deepEqual(pngSize(new URL('../img/icons/app-icon-maskable-512.png', import.meta.url)), [512, 512]);
  assert.deepEqual(pngSize(new URL('../img/icons/apple-touch-icon.png', import.meta.url)), [180, 180]);

  const ico = readFileSync(new URL('../img/icons/favicon.ico', import.meta.url));
  assert.equal(ico.readUInt16LE(0), 0);
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt16LE(4), 3);
});
