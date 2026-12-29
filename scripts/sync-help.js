import { readFileSync, writeFileSync } from 'node:fs';
import { helpMarkdown } from '../src/data/helpContent.js';

export const startMarker = '<!-- BEGIN GENERATED HELP -->';
export const endMarker = '<!-- END GENERATED HELP -->';
export const generatedHelp = `${startMarker}\n${helpMarkdown()}\n${endMarker}`;

const path = new URL('../README.md', import.meta.url);
const readme = readFileSync(path, 'utf8');
const start = readme.indexOf(startMarker);
const end = readme.indexOf(endMarker);
if (start < 0 || end < start) throw new Error('Hilfemarkierungen fehlen in README.md');
const updated = readme.slice(0, start) + generatedHelp + readme.slice(end + endMarker.length);
if (process.argv.includes('--check')) {
  if (updated !== readme) throw new Error('README-Hilfe ist veraltet. Bitte npm run docs:sync ausführen.');
} else {
  writeFileSync(path, updated);
}
