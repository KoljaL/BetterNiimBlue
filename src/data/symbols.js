/** Built-in, license-free monochrome SVG pictogram library for thermal labels. */
import { t } from '../i18n/index.js';

const wrapSvg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;

export function getSymbolName(symbol, locale) {
  if (!symbol) return '';
  return t(`symbols.items.${symbol.id}.name`, undefined, locale);
}

export function getSymbolKeywords(symbol, locale) {
  if (!symbol) return '';
  return t(`symbols.items.${symbol.id}.keywords`, undefined, locale);
}

const makeSymbol = (id, svgData) => ({
  id,
  svgData,
  get name() {
    return getSymbolName(this);
  },
  get keywords() {
    return getSymbolKeywords(this);
  },
});

export const SYMBOL_LIBRARY = [
  makeSymbol('warndreieck', wrapSvg('<path d="M12 3L2 20h20L12 3z" fill="none" stroke="#000000" stroke-width="2" stroke-linejoin="round"/><line x1="12" y1="9" x2="12" y2="14" stroke="#000000" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17.2" r="1.2" fill="#000000"/>')),
  makeSymbol('blitz', wrapSvg('<path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z" fill="#000000"/>')),
  makeSymbol('recycling', wrapSvg('<path d="M7 19H4l3-5M17 19h3l-3-5M12 4l3 5H9l3-5z" fill="none" stroke="#000000" stroke-width="1.8" stroke-linejoin="round"/><path d="M6.5 14l2.5-4.3M17.5 14L15 9.7M9.5 19h5" stroke="#000000" stroke-width="2" stroke-linecap="round"/><path d="M11 19l-2-2 2-2M6 12l2.6-.7.7 2.6M18 12l-2.6-.7-.7 2.6" fill="none" stroke="#000000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>')),
  makeSymbol('werkzeug', wrapSvg('<path d="M14.7 6.3a4 4 0 0 0 4.9 5l-2.2-2.2 1.8-1.8 2.2 2.2a4 4 0 0 0-5.4-4.7l-1.3 1.5zm-1.4 1.4l-8.8 8.8a1.7 1.7 0 0 0 2.4 2.4l8.8-8.8-2.4-2.4z" fill="none" stroke="#000000" stroke-width="1.8" stroke-linejoin="round"/>')),
  makeSymbol('telefon', wrapSvg('<path d="M6.5 3h3l1.5 4.5-2 1.5a12 12 0 0 0 6 6l1.5-2L21 14.5v3a2 2 0 0 1-2 2C10.7 19.5 4.5 13.3 4.5 5a2 2 0 0 1 2-2z" fill="none" stroke="#000000" stroke-width="2" stroke-linejoin="round"/>')),
  makeSymbol('email', wrapSvg('<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="#000000" stroke-width="2"/><path d="M3 6l9 7 9-7" fill="none" stroke="#000000" stroke-width="2" stroke-linejoin="round"/>')),
  makeSymbol('globus', wrapSvg('<circle cx="12" cy="12" r="9" fill="none" stroke="#000000" stroke-width="2"/><ellipse cx="12" cy="12" rx="4" ry="9" fill="none" stroke="#000000" stroke-width="1.8"/><line x1="3" y1="12" x2="21" y2="12" stroke="#000000" stroke-width="1.8"/><line x1="4.5" y1="7.5" x2="19.5" y2="7.5" stroke="#000000" stroke-width="1.5"/><line x1="4.5" y1="16.5" x2="19.5" y2="16.5" stroke="#000000" stroke-width="1.5"/>')),
  makeSymbol('pfeil-oben', wrapSvg('<path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="#000000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>')),
  makeSymbol('pfeil-unten', wrapSvg('<path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="#000000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>')),
  makeSymbol('pfeil-rechts', wrapSvg('<path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="#000000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>')),
  makeSymbol('pfeil-links', wrapSvg('<path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="#000000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>')),
  makeSymbol('diese-seite-oben', wrapSvg('<path d="M8 16V4M4.5 7.5L8 4l3.5 3.5M16 16V4M12.5 7.5L16 4l3.5 3.5" fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><line x1="4" y1="20" x2="20" y2="20" stroke="#000000" stroke-width="2.4" stroke-linecap="round"/>')),
  makeSymbol('haken', wrapSvg('<path d="M4 12.5l5.5 5.5L20 6.5" fill="none" stroke="#000000" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>')),
  makeSymbol('kreuz', wrapSvg('<line x1="5" y1="5" x2="19" y2="19" stroke="#000000" stroke-width="2.6" stroke-linecap="round"/><line x1="19" y1="5" x2="5" y2="19" stroke="#000000" stroke-width="2.6" stroke-linecap="round"/>')),
  makeSymbol('vor-naesse-schuetzen', wrapSvg('<path d="M4 12a8 8 0 0 1 16 0H4z" fill="none" stroke="#000000" stroke-width="2" stroke-linejoin="round"/><path d="M12 12v6a2 2 0 0 1-4 0" fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round"/><line x1="12" y1="3" x2="12" y2="4.5" stroke="#000000" stroke-width="2" stroke-linecap="round"/><circle cx="7" cy="4.5" r="1" fill="#000000"/><circle cx="17" cy="4.5" r="1" fill="#000000"/>')),
  makeSymbol('pruefzeichen', wrapSvg('<circle cx="12" cy="12" r="9" fill="none" stroke="#000000" stroke-width="2"/><path d="M7.5 12.2l3 3 6-6.5" fill="none" stroke="#000000" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>')),
  makeSymbol('zerbrechlich', wrapSvg('<path d="M7 3h10l-1 7a4 4 0 0 1-8 0L7 3z" fill="none" stroke="#000000" stroke-width="2" stroke-linejoin="round"/><path d="M12 14v6M8 20h8" stroke="#000000" stroke-width="2" stroke-linecap="round"/><path d="M12 3l-1.5 3.5L13 8l-1 2.5" fill="none" stroke="#000000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>')),
  makeSymbol('flamme', wrapSvg('<path d="M12 2.5c2 3.5 5 5.6 5 10a5 5 0 0 1-10 0c0-2.1 1-3.8 2-5 .2 1.8 1 2.7 1.8 2.7C11.4 8 11.6 5.2 12 2.5z" fill="none" stroke="#000000" stroke-width="2" stroke-linejoin="round"/>')),
  makeSymbol('schloss', wrapSvg('<rect x="5" y="10" width="14" height="11" rx="2" fill="none" stroke="#000000" stroke-width="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="15.5" r="1.4" fill="#000000"/>')),
  makeSymbol('info', wrapSvg('<circle cx="12" cy="12" r="9" fill="none" stroke="#000000" stroke-width="2"/><circle cx="12" cy="7.8" r="1.2" fill="#000000"/><line x1="12" y1="11" x2="12" y2="17" stroke="#000000" stroke-width="2.2" stroke-linecap="round"/>')),
  makeSymbol('stern', wrapSvg('<polygon points="12,3 14.8,8.7 21,9.6 16.5,14 17.6,20.2 12,17.2 6.4,20.2 7.5,14 3,9.6 9.2,8.7" fill="none" stroke="#000000" stroke-width="2" stroke-linejoin="round"/>')),
  makeSymbol('uhr', wrapSvg('<circle cx="12" cy="12" r="9" fill="none" stroke="#000000" stroke-width="2"/><path d="M12 7v5l3.5 2.5" fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>')),
  makeSymbol('standort', wrapSvg('<path d="M12 21s-6-5.7-6-10.5a6 6 0 1 1 12 0C18 15.3 12 21 12 21z" fill="none" stroke="#000000" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="10.5" r="2.2" fill="#000000"/>')),
  makeSymbol('paket', wrapSvg('<polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="none" stroke="#000000" stroke-width="2" stroke-linejoin="round"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9" fill="none" stroke="#000000" stroke-width="1.8" stroke-linejoin="round"/>')),
  makeSymbol('batterie', wrapSvg('<rect x="3" y="7" width="16" height="10" rx="1.8" fill="none" stroke="#000000" stroke-width="2"/><rect x="19" y="10" width="2.2" height="4" rx="0.5" fill="#000000"/><rect x="5.8" y="9.8" width="4" height="4.4" fill="#000000"/><rect x="11" y="9.8" width="4" height="4.4" fill="#000000"/>')),
  makeSymbol('herz', wrapSvg('<path d="M12 20s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 12 6.8a4.3 4.3 0 0 1 7.5 3C19.5 15.3 12 20 12 20z" fill="none" stroke="#000000" stroke-width="2" stroke-linejoin="round"/>')),
  makeSymbol('verbot', wrapSvg('<circle cx="12" cy="12" r="9" fill="none" stroke="#000000" stroke-width="2.2"/><line x1="5.8" y1="5.8" x2="18.2" y2="18.2" stroke="#000000" stroke-width="2.2"/>')),
  makeSymbol('dokument', wrapSvg('<path d="M6 3h8l4 4v14H6V3z" fill="none" stroke="#000000" stroke-width="2" stroke-linejoin="round"/><path d="M14 3v4h4M9 12h6M9 16h6" fill="none" stroke="#000000" stroke-width="1.8" stroke-linecap="round"/>')),
];

export function searchSymbols(query = '', locale) {
  const needle = String(query).trim().toLowerCase();
  if (!needle) return SYMBOL_LIBRARY;
  return SYMBOL_LIBRARY.filter((item) => (
    getSymbolName(item, locale).toLowerCase().includes(needle)
    || item.id.toLowerCase().includes(needle)
    || getSymbolKeywords(item, locale).toLowerCase().includes(needle)
  ));
}
