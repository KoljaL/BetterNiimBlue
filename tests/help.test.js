import test from 'node:test';
import assert from 'node:assert/strict';
import { tooltipText } from '../src/ui/tooltips.js';
import { helpMarkdown, helpSections, getHelpSections } from '../src/data/helpContent.js';
import { renderHelpBlock } from '../src/ui/help.js';
import { setLocale } from '../src/i18n/index.js';

test('help blocks render paragraphs, lists and action names as text nodes', () => {
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement: (tag) => ({
      tag,
      dataset: {},
      children: [],
      append(...children) { this.children.push(...children); },
    }),
  };
  try {
    const action = { type: 'action', id: 'panelPrinter', text: '<Drucken>' };
    const paragraph = renderHelpBlock({ type: 'paragraph', content: ['Klicke ', action, '.'] }, 'de');
    assert.equal(paragraph.tag, 'p');
    assert.equal(paragraph.children[0], 'Klicke ');
    assert.equal(paragraph.children[1].tag, 'strong');
    assert.equal(paragraph.children[1].className, 'help-action');
    assert.equal(paragraph.children[1].dataset.helpActionId, 'panelPrinter');
    assert.deepEqual(paragraph.children[1].children, ['<Drucken>']);

    const list = renderHelpBlock({ type: 'list', items: [['Erstens'], [action, ' danach']] }, 'de');
    assert.equal(list.tag, 'ul');
    assert.deepEqual(list.children.map((item) => item.tag), ['li', 'li']);
    assert.equal(list.children[1].children[0].tag, 'strong');

    assert.throws(() => renderHelpBlock({ type: 'unknown' }, 'de'), /Unbekannter Hilfeblock/);
    assert.throws(() => renderHelpBlock({ type: 'unknown' }, 'en'), /Unknown help block/);
    assert.throws(() => renderHelpBlock({ type: 'paragraph', content: [{ type: 'unknown' }] }, 'de'), /Inlinetyp/);
    assert.throws(() => renderHelpBlock({ type: 'paragraph', content: [{ type: 'unknown' }] }, 'en'), /Unknown help inline/);
  } finally {
    globalThis.document = originalDocument;
  }
});

test('help markdown preserves lists, action emphasis and literal special characters in both locales', () => {
  const sections = [{
    title: 'Test',
    blocks: [
      { type: 'paragraph', content: ['Ein <image> & ', { type: 'action', text: 'Neu*' }, '.'] },
      { type: 'list', items: [['{{_nr}}'], [{ type: 'action', text: 'Drucken' }]] },
    ],
  }];
  assert.equal(helpMarkdown(sections, 'de'),
    '### Test\n\nEin &lt;image&gt; &amp; **Neu\\***.\n\n- \\{\\{\\_nr\\}\\}\n- **Drucken**');
  assert.throws(() => helpMarkdown([{ title: 'Test', blocks: [{ type: 'unknown' }] }], 'de'), /Unbekannter Hilfeblock/);
  assert.throws(() => helpMarkdown([{ title: 'Test', blocks: [{ type: 'unknown' }] }], 'en'), /Unknown help block/);
  assert.ok(helpSections.some(({ blocks }) => blocks.some(({ type }) => type === 'list')));
  assert.match(helpMarkdown('en'), /Quick Start & Orientation/);
  assert.match(helpMarkdown('de'), /Schnellstart und Orientierung/);
  assert.equal(getHelpSections('en').length, getHelpSections('de').length);
});

function control({
  id = '', dataset = {}, name = '', text = '', classes = [], card = false, job = false, label = '', type = '', title = '',
} = {}) {
  return {
    id,
    dataset,
    name,
    textContent: text,
    type,
    tagName: type ? 'INPUT' : 'BUTTON',
    classList: { contains: (value) => classes.includes(value) },
    matches: () => false,
    closest: (selector) => {
      if (selector === '.card') return card;
      if (selector === '.job') return job;
      if (selector === 'label') return label ? { textContent: label } : null;
      return null;
    },
    getAttribute: (key) => (key === 'title' ? title : null),
  };
}

test('tooltip explains template replacement, export boundaries and dynamic imports in en and de', () => {
  setLocale('de');
  assert.match(tooltipText(control({ dataset: { action: 'new' } }), 'de'), /ersetzt|Ersetzt/);
  assert.match(tooltipText(control({ dataset: { action: 'export' } }), 'de'), /Datensätze und Kalibrierung sind nicht enthalten/);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'actions.batch-apply-mapping' } }), 'de'), /Spaltenzuordnung|ersetzt/);
  assert.match(tooltipText(control({ dataset: { field: 'name' } }), 'de'), /\{\{name\}\}/);

  assert.match(tooltipText(control({ dataset: { action: 'new' } }), 'en'), /Replaces the current template/);
  assert.match(tooltipText(control({ dataset: { action: 'export' } }), 'en'), /Records and calibration are not included/);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'actions.batch-apply-mapping' } }), 'en'), /replaces existing records/i);
  assert.match(tooltipText(control({ dataset: { field: 'name' } }), 'en'), /\{\{name\}\}/);
  setLocale('en');
});

test('context distinguishes cancelling an import from aborting a print job using stable keys', () => {
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'actions.batch-cancel-mapping' } }), 'de'), /bisherigen|bestehenden|vorhandenen|Datensätze/);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'actions.job-abort' }, job: true }), 'de'), /gedruckte|übertragenen Etiketten/);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'dynamic.cardCheckbox' }, card: true, type: 'checkbox' }), 'de'), /nicht gelöscht/);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'dynamic.cardCopies' }, card: true, type: 'number' }), 'de'), /PNG-Kontaktbogen/);

  assert.match(tooltipText(control({ dataset: { tooltipKey: 'actions.batch-cancel-mapping' } }), 'en'), /existing records|currently loaded/i);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'actions.job-abort' }, job: true }), 'en'), /printed labels/i);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'dynamic.cardCheckbox' }, card: true, type: 'checkbox' }), 'en'), /not deleted|does not delete/i);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'dynamic.cardCopies' }, card: true, type: 'number' }), 'en'), /contact sheet|PNG/i);
});

test('locked elements, resize handles and preview settings resolve via stable keys', () => {
  assert.match(tooltipText(control({ dataset: { hit: 'element-1' }, classes: ['locked'] }), 'de'), /Verschieben und Skalieren sind gesperrt/);
  assert.match(tooltipText(control({ dataset: { handle: 'nw' } }), 'de'), /Alt deaktiviert/);
  assert.match(tooltipText(control({ name: 'threshold' }), 'de'), /Höhere Werte machen mehr Pixel schwarz/);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'actions.sim-calibration' }, type: 'checkbox' }), 'de'), /Profil/);

  assert.match(tooltipText(control({ dataset: { hit: 'element-1' }, classes: ['locked'] }), 'en'), /locked/i);
  assert.match(tooltipText(control({ dataset: { handle: 'nw' } }), 'en'), /Hold Alt to disable/);
  assert.match(tooltipText(control({ name: 'threshold' }), 'en'), /Higher values/);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'actions.sim-calibration' }, type: 'checkbox' }), 'en'), /profile/i);
});

test('control-specific tooltips override reused field names', () => {
  assert.match(
    tooltipText(control({ name: 'rotationDeg', dataset: { tooltipKey: 'fields.calRotationDeg' } }), 'de'),
    /Kalibrier|Druckbild|Drehung/i,
  );
  assert.notEqual(
    tooltipText(control({ name: 'rotationDeg', dataset: { tooltipKey: 'fields.calRotationDeg' } }), 'en'),
    tooltipText(control({ name: 'rotationDeg' }), 'en'),
  );
  assert.match(
    tooltipText(control({ name: 'rotationDeg', dataset: { tooltipKey: 'fields.rotationDeg' } }), 'en'),
    /rotate|90°/i,
  );
});

test('ellipse, line-style, symbol picker, gallery, SVG, fit and rulers controls resolve via stable keys', () => {
  assert.match(tooltipText(control({ dataset: { add: 'ellipse' } }), 'de'), /Ellipse/);
  assert.match(tooltipText(control({ name: 'lineStyle' }), 'de'), /gestrichelte oder gepunktete.*Vorschau und Druck/);
  assert.match(tooltipText(control({ dataset: { action: 'open-gallery' } }), 'de'), /Vorlagen/);
  assert.match(tooltipText(control({ dataset: { action: 'open-symbols' } }), 'de'), /Piktogramm|Symbol/);
  assert.match(tooltipText(control({ dataset: { action: 'import-svg' } }), 'de'), /SVG/);
  assert.match(tooltipText(control({ name: 'invert' }), 'de'), /Tauscht.*schwarze.*weiße/i);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'actions.gallery-save' } }), 'de'), /lokal im Browser/);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'actions.fit-width' } }), 'de'), /linken und rechten Etikettenrand/);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'actions.fit-height' } }), 'de'), /oberen und unteren Etikettenrand/);
  assert.match(tooltipText(control({ id: 'rulers', type: 'checkbox' }), 'de'), /Millimeter-Lineale/);

  assert.match(tooltipText(control({ dataset: { add: 'ellipse' } }), 'en'), /ellipse/i);
  assert.match(tooltipText(control({ name: 'lineStyle' }), 'en'), /dashed|dotted/i);
  assert.match(tooltipText(control({ dataset: { action: 'open-gallery' } }), 'en'), /Templates/);
  assert.match(tooltipText(control({ dataset: { action: 'open-symbols' } }), 'en'), /pictogram|symbol/i);
  assert.match(tooltipText(control({ dataset: { action: 'import-svg' } }), 'en'), /SVG/);
  assert.match(tooltipText(control({ name: 'invert' }), 'en'), /Swaps.*black.*white/i);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'actions.gallery-save' } }), 'en'), /locally in/i);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'actions.fit-width' } }), 'en'), /left and right label margins/i);
  assert.match(tooltipText(control({ dataset: { tooltipKey: 'actions.fit-height' } }), 'en'), /top and bottom label margins/i);
  assert.match(tooltipText(control({ id: 'rulers', type: 'checkbox' }), 'en'), /millimeter rulers/i);
});
