import test from 'node:test';
import assert from 'node:assert/strict';
import { tooltipText } from '../src/ui/tooltips.js';
import { helpMarkdown, helpSections } from '../src/data/helpContent.js';
import { renderHelpBlock } from '../src/ui/help.js';

test('help blocks render paragraphs, lists and action names as text nodes', () => {
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement: (tag) => ({
      tag,
      children: [],
      append(...children) { this.children.push(...children); },
    }),
  };
  try {
    const action = { type: 'action', text: '<Drucken>' };
    const paragraph = renderHelpBlock({ type: 'paragraph', content: ['Klicke ', action, '.'] });
    assert.equal(paragraph.tag, 'p');
    assert.equal(paragraph.children[0], 'Klicke ');
    assert.equal(paragraph.children[1].tag, 'strong');
    assert.equal(paragraph.children[1].className, 'help-action');
    assert.deepEqual(paragraph.children[1].children, ['<Drucken>']);
    const list = renderHelpBlock({ type: 'list', items: [['Erstens'], [action, ' danach']] });
    assert.equal(list.tag, 'ul');
    assert.deepEqual(list.children.map((item) => item.tag), ['li', 'li']);
    assert.equal(list.children[1].children[0].tag, 'strong');
    assert.throws(() => renderHelpBlock({ type: 'unknown' }), /Unbekannter Hilfeblock/);
    assert.throws(() => renderHelpBlock({ type: 'paragraph', content: [{ type: 'unknown' }] }), /Inlinetyp/);
  } finally {
    globalThis.document = originalDocument;
  }
});

test('help markdown preserves lists, action emphasis and literal special characters', () => {
  const sections = [{
    title: 'Test',
    blocks: [
      { type: 'paragraph', content: ['Ein <image> & ', { type: 'action', text: 'Neu*' }, '.'] },
      { type: 'list', items: [['{{_nr}}'], [{ type: 'action', text: 'Drucken' }]] },
    ],
  }];
  assert.equal(helpMarkdown(sections),
    '### Test\n\nEin &lt;image&gt; &amp; **Neu\\***.\n\n- \\{\\{\\_nr\\}\\}\n- **Drucken**');
  assert.throws(() => helpMarkdown([{ title: 'Test', blocks: [{ type: 'unknown' }] }]), /Unbekannter Hilfeblock/);
  assert.ok(helpSections.some(({ blocks }) => blocks.some(({ type }) => type === 'list')));
});

function control({ dataset = {}, name = '', text = '', classes = [], card = false, job = false, label = '', type = '', title = '' } = {}) {
  return {
    dataset, name, textContent: text, type, tagName: type ? 'INPUT' : 'BUTTON',
    classList: { contains: (value) => classes.includes(value) },
    matches: () => false,
    closest: (selector) => {
      if (selector === '.card') return card;
      if (selector === '.job') return job;
      if (selector === 'label') return label ? { textContent: label } : null;
      return null;
    },
    getAttribute: (key) => key === 'title' ? title : null,
  };
}

test('tooltip explains template replacement, export boundaries and dynamic imports', () => {
  assert.match(tooltipText(control({ dataset: { action: 'new' } })), /ersetzt|Ersetzt/);
  assert.match(tooltipText(control({ dataset: { action: 'export' } })), /Datensätze und Kalibrierung sind nicht enthalten/);
  assert.match(tooltipText(control({ text: '42 Datensätze übernehmen' })), /ersetzt die bisherigen Datensätze/);
  assert.match(tooltipText(control({ dataset: { field: 'name' } })), /\{\{name\}\}/);
});

test('context distinguishes cancelling an import from aborting a print job', () => {
  assert.match(tooltipText(control({ text: 'Abbrechen' })), /bisher übernommenen Datensätze/);
  assert.match(tooltipText(control({ text: 'Abbrechen', job: true })), /gedruckte Etiketten/);
  assert.match(tooltipText(control({ card: true, type: 'checkbox' })), /nicht gelöscht/);
  assert.match(tooltipText(control({ card: true, type: 'number' })), /PNG-Kontaktbogen/);
});

test('locked elements, resize handles and preview settings describe the actual operation', () => {
  assert.match(tooltipText(control({ dataset: { hit: 'element-1' }, classes: ['locked'] })), /Verschieben und Skalieren sind gesperrt/);
  assert.match(tooltipText(control({ dataset: { handle: 'nw' } })), /Alt deaktiviert/);
  assert.match(tooltipText(control({ name: 'threshold' })), /Höhere Werte machen mehr Pixel schwarz/);
  assert.match(tooltipText(control({ label: 'Kalibrierung anwenden', type: 'checkbox' })), /Profil selbst wird nicht geändert/);
});

test('control-specific tooltips override reused field names', () => {
  assert.equal(
    tooltipText(control({ name: 'rotationDeg', dataset: { tooltip: 'Elementrotation.' } })),
    'Elementrotation.',
  );
});

test('ellipse and line-style controls have useful tooltips', () => {
  const ellipse = tooltipText(control({ dataset: { add: 'ellipse' } }));
  assert.match(ellipse, /Ellipse/);
  assert.match(ellipse, /wählt das Element aus/);
  assert.match(tooltipText(control({ name: 'lineStyle' })), /gestrichelte oder gepunktete.*Vorschau und Druck/);
});

test('symbol picker, template gallery and SVG import controls have useful tooltips', () => {
  assert.match(tooltipText(control({ dataset: { action: 'open-gallery' } })), /Vorlagen-Galerie/);
  assert.match(tooltipText(control({ dataset: { action: 'open-symbols' } })), /Piktogramm|Symbol/);
  assert.match(tooltipText(control({ dataset: { action: 'import-svg' } })), /SVG/);
  assert.match(tooltipText(control({ name: 'invert' })), /Invertiert/);
  assert.match(tooltipText(control({ text: 'Aktuelle Vorlage speichern' })), /lokal im Browser/);
});

test('fit buttons and rulers toggle have tooltips', () => {
  assert.match(tooltipText(control({ text: 'Breite füllen' })), /linken und rechten Etikettenrand/);
  assert.match(tooltipText(control({ text: 'Höhe füllen' })), /oberen und unteren Etikettenrand/);
  assert.match(tooltipText({ ...control({ type: 'checkbox' }), id: 'rulers' }), /Millimeter-Lineale/);
});
