import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveValue, extractFields, parseJsonRecords } from '../src/data/merge.js';
import { parseCsv, detectDelimiter, parseTable, autoMap, applyMapping } from '../src/data/csvImport.js';
import { createDefaultTemplate } from '../src/model/schema.js';

test('missing, null and prototype fields render as empty strings and are reported', () => {
  const r = resolveValue('{{a}}|{{ b }}|{{c}}|{{constructor}}|{{d}}', { a: 0, b: null, d: false });
  assert.equal(r.text, '0||||false');
  assert.deepEqual(r.missing, ['b', 'c', 'constructor']);
  assert.equal(resolveValue('{{x}}', null).text, '');
  assert.equal(resolveValue('a {{}} b', {}).text.includes('{{'), false);
});

test('template fields are unique', () => {
  assert.deepEqual(extractFields(createDefaultTemplate()), ['titel', 'nr']);
});

test('JSON records must be an array of objects', () => {
  assert.equal(parseJsonRecords('[{"a":1}]').length, 1);
  assert.throws(() => parseJsonRecords('{"a":1}'), /Array/);
  assert.throws(() => parseJsonRecords('[1]'), /Eintrag 1/);
  assert.throws(() => parseJsonRecords('nope'), /JSON/);
});

test('CSV quotes, doubled quotes, embedded delimiters and line breaks', () => {
  const rows = parseCsv('\uFEFFa,b\r\n"x, y","say ""hi"""\r\n"line1\nline2",\r\n\r\n"",z', ',');
  assert.deepEqual(rows, [['a', 'b'], ['x, y', 'say "hi"'], ['line1\nline2', ''], ['', 'z']]);
  assert.deepEqual(parseCsv('a,12" pipe', ','), [['a', '12" pipe']]);
  assert.throws(() => parseCsv('a,"open', ','), /nicht geschlossen/);
});

test('delimiter detection ignores delimiters inside quotes', () => {
  assert.equal(detectDelimiter('titel;nr\n"a,b,c,d";1\n"e,f";2'), ';');
  assert.equal(detectDelimiter('titel\tnr\na\t1,5'), '\t');
  assert.equal(detectDelimiter('titel,nr\n"a;b",1'), ',');
  assert.equal(detectDelimiter('single'), ',');
});

test('header detection, mapping and short rows', () => {
  const table = parseTable('Titel;Nummer\nSchraube;A-1\nMutter', { placeholders: ['titel', 'nr'] });
  assert.equal(table.hasHeader, true);
  const mapping = autoMap(table, ['titel', 'nr']);
  assert.deepEqual(mapping, { titel: 0, nr: null });
  mapping.nr = 1;
  const records = applyMapping(table, mapping);
  assert.deepEqual(records[0], { Titel: 'Schraube', Nummer: 'A-1', titel: 'Schraube', nr: 'A-1' });
  assert.equal(records[1].titel, 'Mutter');
  assert.equal('nr' in records[1], false);
});

test('unmapping a placeholder hides a column of the same name', () => {
  const table = parseTable('titel,nr\na,1', { placeholders: ['titel', 'nr'] });
  assert.deepEqual(applyMapping(table, { titel: 0, nr: null }), [{ titel: 'a' }]);
});

test('files without header map by position; duplicate headers stay unique', () => {
  const table = parseTable('1;2\n3;4', { placeholders: ['titel', 'nr'] });
  assert.equal(table.hasHeader, false);
  assert.deepEqual(autoMap(table, ['titel', 'nr']), { titel: 0, nr: 1 });
  assert.deepEqual(parseTable('a,a\n1,2', { hasHeader: true }).headers, ['a', 'a (2)']);
});
