import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSeriesItems, extractFields, parseJsonRecords, placeholderOptions, resolveValue,
} from '../src/data/merge.js';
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

test('placeholder options combine record and template fields in stable unique order', () => {
  const template = createDefaultTemplate();
  template.elements[0].value = '{{vorlage}} {{titel}} {{_nr}}';
  assert.deepEqual(
    placeholderOptions([{ artikel: 'Mutter', titel: 'M3' }, { ort: 'Lager', artikel: 'Schraube' }], template),
    ['artikel', 'titel', 'ort', 'vorlage', 'nr', '_nr', '_nr04', '_gesamt', '_datum', '_monat', '_jahr'],
  );
});

test('system placeholders are formatted independently from record fields', () => {
  const context = { nr: 12, total: 28, date: new Date(2025, 0, 7) };
  const result = resolveValue(
    '{{_nr}}|{{_nr04}}|{{_gesamt}}|{{_datum}}|{{_monat}}|{{_jahr}}|{{_extra}}',
    { _nr: 'record value', _extra: 'normal field' },
    context,
  );
  assert.equal(result.text, '12|0012|28|07.01.2025|01/2025|2025|normal field');
  assert.deepEqual(result.missing, []);
  assert.deepEqual(
    extractFields({ elements: [{ value: '{{_nr}} {{_custom}} {{code}}' }] }),
    ['_custom', 'code'],
  );
});

test('series item contexts count every copy in order and share the total', () => {
  const date = new Date(2025, 0, 7);
  const items = createSeriesItems([
    { index: 3, data: { sku: 'A' }, copies: 2 },
    { index: 8, data: { sku: 'B' }, copies: 1 },
  ], date);
  assert.deepEqual(items.map(({ index, copyIndex, copies, context }) => [
    index, copyIndex, copies, context.nr, context.total, context.date,
  ]), [
    [3, 1, 1, 1, 3, date],
    [3, 2, 1, 2, 3, date],
    [8, 1, 1, 3, 3, date],
  ]);
  assert.deepEqual(items.map((item) => resolveValue('{{_nr}}/{{_nr04}}', item.data, item.context).text), [
    '1/0001', '2/0002', '3/0003',
  ]);
});

test('JSON records must be an array of objects', () => {
  assert.equal(parseJsonRecords('[{"a":1}]').length, 1);
  assert.throws(() => parseJsonRecords('{"a":1}'), /array/i);
  assert.throws(() => parseJsonRecords('[1]'), /(Entry|Eintrag) 1/);
  assert.throws(() => parseJsonRecords('nope'), /JSON/);
});

test('CSV quotes, doubled quotes, embedded delimiters and line breaks', () => {
  const rows = parseCsv('\uFEFFa,b\r\n"x, y","say ""hi"""\r\n"line1\nline2",\r\n\r\n"",z', ',');
  assert.deepEqual(rows, [['a', 'b'], ['x, y', 'say "hi"'], ['line1\nline2', ''], ['', 'z']]);
  assert.deepEqual(parseCsv('a,12" pipe', ','), [['a', '12" pipe']]);
  assert.throws(() => parseCsv('a,"open', ','), /unclosed|nicht geschlossen/i);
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
