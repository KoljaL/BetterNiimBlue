/** Modal pictogram picker with search and white/black background preview. */
import { searchSymbols } from '../data/symbols.js';
import { svgDataUrl } from '../render/svgRaster.js';
import { h } from './dom.js';

export function createSymbolPicker({ onSelect }) {
  let darkBg = false;
  let query = '';

  const searchInput = h('input', {
    type: 'search',
    class: 'picker-search',
    placeholder: 'Symbol suchen …',
    'aria-label': 'Symbole durchsuchen',
    oninput: (e) => {
      query = e.target.value;
      renderGrid();
    },
  });

  const bgWhiteBtn = h('button', {
    type: 'button',
    'aria-pressed': 'true',
    onclick: () => {
      darkBg = false;
      syncBgButtons();
      renderGrid();
    },
  }, 'Weißer Hintergrund');

  const bgBlackBtn = h('button', {
    type: 'button',
    'aria-pressed': 'false',
    onclick: () => {
      darkBg = true;
      syncBgButtons();
      renderGrid();
    },
  }, 'Schwarzer Hintergrund');

  const grid = h('div', { class: 'symbol-grid', role: 'list' });
  const closeBtn = h('button', { type: 'button', onclick: () => dialog.close() }, 'Schließen');

  const dialog = h('dialog', { class: 'picker-dialog', 'aria-labelledby': 'symbol-picker-title' },
    h('div', { class: 'picker-header' },
      h('h2', { id: 'symbol-picker-title' }, 'Piktogramm-Bibliothek'),
      closeBtn),
    h('div', { class: 'picker-controls' },
      searchInput,
      h('div', { class: 'picker-bg-toggle', role: 'group', 'aria-label': 'Vorschau-Hintergrund' },
        bgWhiteBtn,
        bgBlackBtn)),
    grid);

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  function syncBgButtons() {
    bgWhiteBtn.setAttribute('aria-pressed', String(!darkBg));
    bgBlackBtn.setAttribute('aria-pressed', String(darkBg));
    grid.classList.toggle('is-dark-bg', darkBg);
  }

  function renderGrid() {
    const items = searchSymbols(query);
    if (!items.length) {
      grid.replaceChildren(h('p', { class: 'empty-hint wide' }, 'Keine passenden Symbole gefunden.'));
      return;
    }
    grid.replaceChildren(...items.map((symbol) => {
      const img = h('img', {
        src: svgDataUrl(symbol.svgData),
        alt: '',
        width: 36,
        height: 36,
        draggable: false,
      });
      return h('button', {
        type: 'button',
        class: 'symbol-tile',
        role: 'listitem',
        title: `${symbol.name} einfügen`,
        'aria-label': `Symbol „${symbol.name}“ einfügen`,
        onclick: () => {
          onSelect({ ...symbol, invert: darkBg });
          dialog.close();
        },
      },
      h('span', { class: 'symbol-preview' }, img),
      h('span', { class: 'symbol-name' }, symbol.name));
    }));
  }

  document.body.append(dialog);

  return {
    open() {
      query = '';
      searchInput.value = '';
      syncBgButtons();
      renderGrid();
      dialog.showModal();
      searchInput.focus();
    },
    close() {
      if (dialog.open) dialog.close();
    },
  };
}
