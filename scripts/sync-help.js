import { readFileSync, writeFileSync } from 'node:fs';
import { helpMarkdown } from '../src/data/helpContent.js';

export const startMarker = '<!-- BEGIN GENERATED HELP -->';
export const endMarker = '<!-- END GENERATED HELP -->';
export const generatedHelp = `${startMarker}\n${helpMarkdown()}\n${endMarker}`;

const path = new URL('../doku.md', import.meta.url);
const documentation = readFileSync(path, 'utf8');
const start = documentation.indexOf(startMarker);
const end = documentation.indexOf(endMarker);
if (start < 0 || end < start) throw new Error('Hilfemarkierungen fehlen in doku.md');
const updated = documentation.slice(0, start) + generatedHelp + documentation.slice(end + endMarker.length);
if (process.argv.includes('--check')) {
  if (updated !== documentation) throw new Error('Benutzerhilfe in doku.md ist veraltet. Bitte npm run docs:sync ausführen.');
} else {
  writeFileSync(path, updated);
}
