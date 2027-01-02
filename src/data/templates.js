import { normalizeLayout } from '../model/layout.js';
import { t } from '../i18n/index.js';

export function getTemplateName(entry, locale) {
  if (!entry) return '';
  if (entry.nameKey) return t(entry.nameKey, undefined, locale);
  return t(`templates.names.${entry.id}`, undefined, locale);
}

const withLocalizedName = (entry) => ({
  ...entry,
  nameKey: `templates.names.${entry.id}`,
  get name() {
    return getTemplateName(this);
  },
});

// Vorlagen hier ergänzen: eindeutige ID, Name, Format ("single"/"double") und Elemente.
// Alle Koordinaten und Abmessungen sind in Millimetern.
const serif = 'Times New Roman, serif';
const sans = 'Arial, Helvetica, sans-serif';
const mono = 'Courier New, monospace';

const text = (id, x, y, w, h, value, fontSizePt, options = {}) => ({
  id, type: 'text', rotationDeg: 0, name: '', groupId: null, locked: false,
  x, y, w, h, value, fontSizePt, fontFamily: sans,
  fontWeight: 'normal', align: 'left', verticalAlign: 'middle', overflow: 'shrink',
  fontStyle: 'normal', underline: false, textTransform: 'none', letterSpacingMm: 0,
  textColor: 'black', background: 'none', paddingMm: 0.5, ...options,
});
const frame = (id, x, y, w, h, options = {}) => ({
  id, type: 'rect', rotationDeg: 0, name: '', groupId: null, locked: false,
  x, y, w, h, cornerRadiusMm: 0, strokeWidthMm: 0.3,
  strokeAlign: 'inside', strokeColor: 'black', fill: 'none', lineStyle: 'solid', ...options,
});
const line = (id, x1, y1, x2, y2, strokeWidthMm = 0.25) => ({
  id, type: 'line', rotationDeg: 0, name: '', groupId: null, locked: false,
  x1, y1, x2, y2, strokeWidthMm, strokeColor: 'black', lineStyle: 'solid',
});
const qr = (id, x, y, size, value) => ({
  id, type: 'qr', rotationDeg: 0, name: '', groupId: null, locked: false,
  x, y, w: size, h: size, value, errorCorrection: 'M', quietZoneModules: 4,
});
const barcode = (id, x, y, w, h, value) => ({
  id, type: 'barcode', rotationDeg: 0, name: '', groupId: null, locked: false,
  x, y, w, h, value, symbology: 'code128', quietZoneModules: 10, showText: true,
});

export const BUILT_IN_TEMPLATES = [
  {
    id: 'werkstatt-schild', format: 'single',
    elements: [
      frame('rahmen', 1, 1, 48, 28, { cornerRadiusMm: 2, strokeWidthMm: 0.5 }),
      text('kopf', 3, 2.5, 44, 5, 'NORDWERK', 13, { fontFamily: serif, fontWeight: 'bold', align: 'center' }),
      text('untertitel', 3, 7.5, 44, 3.2, 'MECHANISCHE WERKSTATT', 7, { fontFamily: serif, align: 'center' }),
      line('linie', 4, 11.5, 46, 11.5, 0.4),
      text('typ', 4, 13, 42, 5, 'DREHBANK  D-12', 10, { fontFamily: serif, fontWeight: 'bold', align: 'center' }),
      text('daten', 4, 19, 42, 3.5, 'NR. 1248   |   BAUJAHR 1956', 7, { fontFamily: serif, align: 'center' }),
      text('ort', 4, 23.5, 42, 3, 'HAMBURG', 7, { fontFamily: serif, align: 'center' }),
    ],
  },
  {
    id: 'pruefung', format: 'single',
    elements: [
      frame('rahmen', 1, 1, 48, 28, { strokeWidthMm: 0.55 }),
      text('kopf', 3, 2, 44, 5, 'GEPRÜFT', 15, { fontWeight: 'bold', align: 'center' }),
      line('trennung', 2, 8, 48, 8, 0.45),
      text('geraet', 3, 9, 44, 4, 'ANLAGE: PUMPE 04', 8, { fontWeight: 'bold' }),
      line('spalte', 25, 14, 25, 28),
      text('datum-label', 3, 14.5, 20, 3, 'PRÜFDATUM', 7),
      text('datum', 3, 18, 20, 6, '06 / 2026', 10, { fontWeight: 'bold' }),
      text('naechste-label', 27, 14.5, 20, 3, 'NÄCHSTE', 7),
      text('naechste', 27, 18, 20, 6, '06 / 2027', 10, { fontWeight: 'bold' }),
    ],
  },
  {
    id: 'lager-barcode', format: 'single',
    elements: [
      text('lager', 2, 1.5, 29, 4, 'ERSATZTEILLAGER', 8, { fontWeight: 'bold' }),
      text('platz', 33, 1.5, 15, 4, 'B-04', 11, { fontWeight: 'bold', align: 'right' }),
      line('linie', 2, 6.5, 48, 6.5),
      text('artikel', 2, 7, 46, 5, 'KUGELLAGER 6204', 10, { fontWeight: 'bold' }),
      barcode('barcode', 3, 13, 44, 14, '6204-2RS'),
    ],
  },
  {
    id: 'inventar-qr', format: 'single',
    elements: [
      frame('qr-rahmen', 2, 4, 22, 22, { cornerRadiusMm: 1 }),
      qr('qr', 3, 5, 20, 'INV-2048'),
      text('kopf', 26, 3, 22, 4, 'INVENTAR', 9, { fontWeight: 'bold' }),
      line('linie', 26, 8, 48, 8, 0.4),
      text('nummer', 26, 9, 22, 5, 'INV-2048', 11, { fontFamily: mono, fontWeight: 'bold' }),
      text('geraet', 26, 15, 22, 4, 'MESSGERÄT', 8),
      text('ort', 26, 20, 22, 4, 'RAUM 12', 8),
    ],
  },
  {
    id: 'materialkarte', format: 'single',
    elements: [
      text('kopf', 2, 2, 46, 4, 'MATERIALKARTE', 10, { fontWeight: 'bold' }),
      line('oben', 2, 7, 48, 7, 0.45),
      text('bezeichnung', 2, 8, 46, 5, 'MESSING RUND', 12, { fontWeight: 'bold' }),
      line('spalte', 25, 14, 25, 28),
      text('mass-label', 2, 15, 21, 3, 'ABMESSUNG', 7),
      text('mass', 2, 19, 21, 6, 'Ø 12 mm', 10),
      text('charge-label', 27, 15, 21, 3, 'CHARGE', 7),
      text('charge', 27, 19, 21, 6, 'M-042', 10, { fontFamily: mono }),
    ],
  },
  {
    id: 'ablage', format: 'single',
    elements: [
      frame('rahmen', 1.5, 1.5, 47, 27, { cornerRadiusMm: 3, strokeWidthMm: 0.7 }),
      text('rubrik', 4, 3, 42, 4, 'WERKZEUGSCHRANK', 8, { align: 'center' }),
      line('links', 4, 9, 16, 9),
      line('rechts', 34, 9, 46, 9),
      text('fach', 4, 9, 42, 11, 'SCHUBLADE 03', 16, { fontWeight: 'bold', align: 'center' }),
      text('inhalt', 4, 21, 42, 4, 'BOHRER & SENKER', 9, { align: 'center' }),
    ],
  },
  {
    id: 'everyday-essentials', format: 'single',
    elements: [
      frame('rahmen', 1, 1, 48, 28, { cornerRadiusMm: 2, strokeWidthMm: 0.3 }),
      text('stern', 3.5, 3.5, 3, 4, '✦', 9, { align: 'center', paddingMm: 0 }),
      text('kopf', 7.5, 3.5, 38, 4, 'EVERYDAY ESSENTIALS', 7.5, { fontWeight: 'bold', letterSpacingMm: 0.15 }),
      line('linie', 4, 9, 46, 9, 0.2),
      text('titel', 4, 11, 42, 6, 'Made to organize', 13, { fontFamily: serif, fontWeight: 'bold' }),
      text('untertitel', 4, 18, 30, 4, 'Simple. Clear. Yours.', 8),
      text('fuss', 4, 23, 30, 3, 'DESIGNED FOR EVERY DAY', 6, { letterSpacingMm: 0.1 }),
      qr('qr', 37, 18, 8, 'https://example.com'),
    ],
  },
  {
    id: 'mini-werkstatt', format: 'double',
    elements: [
      frame('rahmen', 1, 1, 23, 28, { cornerRadiusMm: 1.5, strokeWidthMm: 0.4 }),
      text('marke', 2, 3, 21, 5, 'NORDWERK', 9, { fontFamily: serif, fontWeight: 'bold', align: 'center' }),
      line('oben', 3, 9, 22, 9),
      text('teil', 2, 10, 21, 6, 'VENTIL', 11, { fontFamily: serif, fontWeight: 'bold', align: 'center' }),
      text('nummer', 2, 17, 21, 4, 'NR. 048', 8, { fontFamily: serif, align: 'center' }),
      line('unten', 5, 22, 20, 22),
      text('ort', 2, 23, 21, 3, 'HAMBURG', 6.5, { fontFamily: serif, align: 'center' }),
    ],
  },
  {
    id: 'mini-lager', format: 'double',
    elements: [
      text('kopf', 1.5, 2, 22, 4, 'LAGERPLATZ', 8, { align: 'center' }),
      line('oben', 2, 7, 23, 7, 0.5),
      text('fach', 1, 8, 23, 10, 'A-07', 19, { fontWeight: 'bold', align: 'center' }),
      line('unten', 2, 19, 23, 19, 0.5),
      text('inhalt', 2, 20, 21, 5, 'SCHRAUBEN M4', 8, { align: 'center' }),
      text('regal', 2, 25, 21, 3, 'REGAL 2', 7, { align: 'center' }),
    ],
  },
  {
    id: 'mini-qr', format: 'double',
    elements: [
      text('kopf', 1, 1, 23, 4, 'INVENTAR', 9, { fontWeight: 'bold', align: 'center' }),
      qr('qr', 4.5, 5.5, 16, 'INV-047'),
      text('nummer', 1, 22, 23, 4, 'INV-047', 9, { fontFamily: mono, fontWeight: 'bold', align: 'center' }),
      text('ort', 1, 26, 23, 3, 'WERKSTATT', 6.5, { align: 'center' }),
    ],
  },
  {
    id: 'mini-pruefung', format: 'double',
    elements: [
      frame('rahmen', 1, 1, 23, 28, { strokeWidthMm: 0.5 }),
      text('kopf', 2, 2, 21, 5, 'GEPRÜFT', 10, { fontWeight: 'bold', align: 'center' }),
      line('linie', 2, 8, 23, 8, 0.4),
      text('hinweis', 2, 9, 21, 4, 'NÄCHSTE', 7, { align: 'center' }),
      text('datum', 2, 13, 21, 7, '06 / 27', 13, { fontWeight: 'bold', align: 'center' }),
      text('geraet', 2, 21, 21, 4, 'GERÄT 12', 8, { align: 'center' }),
      text('pruefer', 2, 25, 21, 3, 'PRÜFER: AB', 6, { align: 'center' }),
    ],
  },
  {
    id: 'mini-teil', format: 'double',
    elements: [
      text('kennung', 2, 2, 21, 6, 'M 12', 15, { fontFamily: mono, fontWeight: 'bold' }),
      line('linie', 2, 9, 23, 9, 0.5),
      text('teil', 2, 10, 21, 5, 'SECHSKANT', 8, { fontWeight: 'bold' }),
      text('material', 2, 16, 21, 4, 'EDELSTAHL', 8),
      text('norm', 2, 21, 21, 4, 'DIN 933', 9, { fontFamily: mono }),
      text('charge', 2, 25, 21, 3, 'CHARGE 24-08', 6),
    ],
  },
  {
    id: 'mini-ablage', format: 'double',
    elements: [
      frame('innen', 2, 2, 21, 26, { cornerRadiusMm: 3, strokeWidthMm: 0.35 }),
      text('rubrik', 3, 4, 19, 4, 'WERKZEUG', 7, { align: 'center' }),
      text('nummer', 3, 8.5, 19, 8, '03', 20, { fontFamily: serif, fontWeight: 'bold', align: 'center' }),
      line('linie', 6, 18, 19, 18),
      text('inhalt', 3, 19, 19, 4, 'BOHRER', 9, { fontWeight: 'bold', align: 'center' }),
      text('detail', 3, 23, 19, 3, 'METALL', 7, { align: 'center' }),
    ],
  },
].map(withLocalizedName);

export function builtInTemplate(entry) {
  const double = entry.format === 'double';
  return {
    label: {
      widthMm: double ? 25 : 50, heightMm: 30, cornerRadiusMm: 1, dpi: 203,
      marginsMm: { top: 1, right: 1, bottom: 1, left: 1 },
    },
    print: { density: 3, threshold: 128 },
    layout: double ? {
      mode: 'multiple', carrierWidthMm: 50, carrierHeightMm: 30,
      rows: 1, columns: 2, rotationDeg: 0, gapXmm: 0, gapYmm: 0,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      fillOrder: 'row-major', showGuides: false,
    } : normalizeLayout({ mode: 'single' }),
    elements: entry.elements,
  };
}
