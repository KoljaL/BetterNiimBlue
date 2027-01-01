import { t } from '../i18n/index.js';

export const DELIMITERS = [',', ';', '\t'];

/**
 * RFC 4180 style parser: quoted fields, doubled quotes, line breaks inside quotes, CR/LF.
 */
export function parseCsv(text, delimiter = ',') {
  const src = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  let fieldWasQuoted = false;

  const endField = () => {
    row.push(field);
    field = '';
    fieldWasQuoted = false;
  };
  const endRow = () => {
    const blank = row.length === 0 && field === '' && !fieldWasQuoted;
    endField();
    if (!blank) rows.push(row);
    row = [];
  };

  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch !== '"') field += ch;
      else if (src[i + 1] === '"') {
        field += '"';
        i += 1;
      } else quoted = false;
    } else if (ch === '"' && field === '' && !fieldWasQuoted) {
      quoted = true;
      fieldWasQuoted = true;
    } else if (ch === delimiter) {
      endField();
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      endRow();
    } else {
      field += ch;
    }
  }
  if (quoted) throw new Error(t('errors.csv.unclosedQuote'));
  if (field !== '' || row.length || fieldWasQuoted) endRow();
  return rows;
}

/** Picks the delimiter that splits the first lines most consistently (quotes respected). */
export function detectDelimiter(text) {
  let best = { delimiter: ',', score: 0 };
  for (const delimiter of DELIMITERS) {
    let rows;
    try {
      rows = parseCsv(text, delimiter).slice(0, 20);
    } catch {
      continue;
    }
    if (!rows.length || rows[0].length < 2) continue;
    const consistent = rows.filter((r) => r.length === rows[0].length).length / rows.length;
    const score = consistent * 1000 + Math.min(rows[0].length, 999);
    if (score > best.score) best = { delimiter, score };
  }
  return best.delimiter;
}

const looksNumeric = (s) => /^\s*[-+]?\d+([.,]\d+)?\s*$/.test(s);

/** A header row has unique, non-empty, non-numeric cells or names a template placeholder. */
export function detectHeader(rows, placeholders = []) {
  if (!rows.length) return false;
  const first = rows[0].map((c) => c.trim().toLowerCase());
  const wanted = new Set(placeholders.map((p) => p.toLowerCase()));
  if (first.some((c) => wanted.has(c))) return true;
  if (rows.length < 2) return false;
  return new Set(first).size === first.length && first.every((c) => c !== '' && !looksNumeric(c));
}

export function parseTable(text, { delimiter, hasHeader, placeholders = [] } = {}) {
  const used = delimiter || detectDelimiter(text);
  const all = parseCsv(text, used);
  const header = hasHeader ?? detectHeader(all, placeholders);
  const rows = header ? all.slice(1) : all;
  const columns = all.reduce((max, r) => Math.max(max, r.length), 0);
  const seen = new Set();
  const headers = Array.from({ length: columns }, (_, i) => {
    const raw = header ? (all[0]?.[i] ?? '').trim() : '';
    const fallback = t('common.column', { n: i + 1 });
    let name = raw || fallback;
    for (let n = 2; seen.has(name); n += 1) name = `${raw || fallback} (${n})`;
    seen.add(name);
    return name;
  });
  return { delimiter: used, hasHeader: header, headers, rows };
}

/** Maps each placeholder to a column index (by name; positionally when there is no header). */
export function autoMap(table, placeholders) {
  const lower = table.headers.map((h) => h.trim().toLowerCase());
  return Object.fromEntries(placeholders.map((p, i) => {
    let index = lower.indexOf(p.toLowerCase());
    if (index < 0 && !table.hasHeader && i < table.headers.length) index = i;
    return [p, index < 0 ? null : index];
  }));
}

/**
 * Builds records. Columns are available under their header name; mapped placeholders win.
 * Unmapped placeholders and short rows stay undefined, so merge reports them as missing.
 */
export function applyMapping(table, mapping) {
  return table.rows.map((row) => {
    const entries = table.headers
      .map((h, i) => [h, row[i]])
      .filter(([h, v]) => !Object.hasOwn(mapping, h) && v !== undefined);
    for (const [placeholder, index] of Object.entries(mapping)) {
      if (index !== null && index !== undefined && row[index] !== undefined) entries.push([placeholder, row[index]]);
    }
    return Object.fromEntries(entries);
  });
}
