import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { initPwa, isStandalone, fallbackInstallHint } from '../src/ui/pwa.js';
import { syncToolbarView } from '../src/ui/toolbar.js';
import { setLocale } from '../src/i18n/index.js';

function fakePwa({ standalone = false, secure = true, supported = true, ios = false } = {}) {
  const listeners = {};
  const button = { hidden: false, addEventListener(name, callback) { listeners[`button:${name}`] = callback; } };
  const document = {
    baseURI: 'https://example.test/subdir/',
    getElementById: (id) => (id === 'pwa-install' ? button : null),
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

test('PWA standalone detection and fallback hints in en and de', () => {
  assert.equal(isStandalone({ window: { matchMedia: () => ({ matches: true }) }, navigator: {} }), true);
  assert.equal(isStandalone({ window: { matchMedia: () => ({ matches: false }) }, navigator: { standalone: true } }), true);

  setLocale('de');
  assert.match(fallbackInstallHint({ userAgent: 'Mozilla/5.0 (iPhone)' }), /Teilen/);
  assert.match(fallbackInstallHint({ userAgent: 'Mozilla/5.0 Macintosh' }), /App installieren/);

  setLocale('en');
  assert.match(fallbackInstallHint({ userAgent: 'Mozilla/5.0 (iPhone)' }), /Share/);
  assert.match(fallbackInstallHint({ userAgent: 'Mozilla/5.0 Macintosh' }), /Install app/);
});

test('PWA install button hides in standalone mode and fallback remains honest', async () => {
  setLocale('de');
  const standalone = fakePwa({ standalone: true });
  assert.equal(standalone.button.hidden, true);

  const browser = fakePwa();
  await browser.listeners['button:click']();
  assert.match(browser.messages[0].message, /Browsermenü|Teilen|Startbildschirm/);

  setLocale('en');
  const enBrowser = fakePwa();
  await enBrowser.listeners['button:click']();
  assert.match(enBrowser.messages[0].message, /browser menu|Share|Home screen/i);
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

test('PWA manifest and icon files use relative subdirectory-safe URLs and English defaults', () => {
  const manifest = JSON.parse(readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
  assert.equal(manifest.name, 'BetterNiimBlue');
  assert.equal(manifest.lang, 'en');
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

test('shared toolbar switches view groups and localizes aria-labels', () => {
  const groups = ['edit', 'sim', 'batch'].map((toolbarView) => ({
    dataset: { toolbarView },
    hidden: false,
  }));
  const attributes = {};
  const toolbar = {
    querySelectorAll: (selector) => {
      assert.equal(selector, '[data-toolbar-view]');
      return groups;
    },
    setAttribute: (name, value) => { attributes[name] = value; },
  };

  setLocale('de');
  for (const view of ['edit', 'sim', 'batch']) {
    syncToolbarView(toolbar, view);
    assert.deepEqual(groups.map((group) => group.hidden), ['edit', 'sim', 'batch'].map((name) => name !== view));
    assert.equal(attributes['aria-label'], {
      edit: 'Entwurfswerkzeuge',
      sim: 'Simulationswerkzeuge',
      batch: 'Serienwerkzeuge',
    }[view]);
  }

  setLocale('en');
  for (const view of ['edit', 'sim', 'batch']) {
    syncToolbarView(toolbar, view);
    assert.equal(attributes['aria-label'], {
      edit: 'Design tools',
      sim: 'Simulation tools',
      batch: 'Batch tools',
    }[view]);
  }

  syncToolbarView(toolbar, 'edit', true);
  assert.deepEqual(groups.map((group) => group.hidden), [false, false, true]);
});

test('shared toolbar markup and mobile layout retain required controls', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(html, /id="canvas-toolbar"[^>]*role="toolbar"/);
  assert.match(html, /data-action="undo"/);
  assert.match(html, /data-action="redo"/);
  assert.match(html, /data-toolbar-view="edit"[\s\S]*?data-add="text"[\s\S]*?data-add="rect"[\s\S]*?data-add="ellipse"[\s\S]*?data-add="line"[\s\S]*?data-add="barcode"/);
  assert.match(html, /id="toolbar-sim"[^>]*data-toolbar-view="sim"/);
  assert.match(html, /id="toolbar-batch-tools"[^>]*data-toolbar-view="batch"/);
  assert.match(html, /id="grid"/);
  assert.match(html, /id="guides"/);
  assert.match(css, /\.canvas-toolbar\s*\{[^}]*min-height:\s*40px/s);
  assert.match(css, /@media \(max-width: 900px\)[\s\S]*?\.canvas-toolbar\s*\{[^}]*overflow-x:\s*auto;[^}]*-webkit-overflow-scrolling:\s*touch/s);
  assert.match(css, /\.canvas-toolbar button\.primary\s\{\s*min-height:\s*44px;/);
});
