import { readFileSync, writeFileSync } from 'node:fs';
import { helpMarkdown } from '../src/data/helpContent.js';

export const startMarker = '<!-- BEGIN GENERATED HELP -->';
export const endMarker = '<!-- END GENERATED HELP -->';

export const HELP_TARGETS = [
  { file: 'README.md', locale: 'en' },
  { file: 'README.de.md', locale: 'de' },
  { file: 'doku.md', locale: 'en' },
  { file: 'doku.de.md', locale: 'de' },
];

export function renderGeneratedHelp(locale) {
  return `${startMarker}\n${helpMarkdown(locale)}\n${endMarker}`;
}

export const generatedHelp = renderGeneratedHelp('en');

const checkOnly = process.argv.includes('--check');

for (const { file, locale } of HELP_TARGETS) {
  const path = new URL(`../${file}`, import.meta.url);
  const documentation = readFileSync(path, 'utf8');
  const start = documentation.indexOf(startMarker);
  const end = documentation.indexOf(endMarker);
  if (start < 0 || end < start) {
    throw new Error(`Help markers missing in ${file}`);
  }
  const updated = documentation.slice(0, start) + renderGeneratedHelp(locale) + documentation.slice(end + endMarker.length);
  if (checkOnly) {
    if (updated !== documentation) {
      throw new Error(`Generated user guide in ${file} (${locale}) is out of date. Run npm run docs:sync.`);
    }
  } else {
    writeFileSync(path, updated);
  }
}
