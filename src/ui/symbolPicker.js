/** Modal pictogram picker with search and white/black background preview. */
import { getSymbolName, searchSymbols } from '../data/symbols.js';
import { getLocale, t } from '../i18n/index.js';
import { svgDataUrl } from '../render/svgRaster.js';
import { h } from './dom.js';

export function createSymbolPicker({ onSelect }) {
  let darkBg = false;
  let query = '';

  const titleEl = h('h2', { id: 'symbol-picker-title' }, t('symbols.title'));
  const searchInput = h('input', {
    type: 'search',
    class: 'picker-search',
    placeholder: t('symbols.searchPlaceholder'),
    'aria-label': t('symbols.searchAria'),
    dataset: { tooltipKey: 'controls.pickerSearch' },
    oninput: (e) => {
      query = e.target.value;
      renderGrid();
    },
  });

  const bgWhiteBtn = h('button', {
    type: 'button',
    'aria-pressed': 'true',
    dataset: { tooltipKey: 'actions.symbol-bg-white' },
    onclick: () => {
      darkBg = false;
      syncBgButtons();
      renderGrid();
    },
  }, t('symbols.bgWhite'));

  const bgBlackBtn = h('button', {
    type: 'button',
    'aria-pressed': 'false',
    dataset: { tooltipKey: 'actions.symbol-bg-black' },
    onclick: () => {
      darkBg = true;
      syncBgButtons();
      renderGrid();
    },
  }, t('symbols.bgBlack'));

  const bgGroup = h('div', { class: 'picker-bg-toggle', role: 'group', 'aria-label': t('symbols.bgGroupAria') },
    bgWhiteBtn,
    bgBlackBtn);

  const grid = h('div', { class: 'symbol-grid', role: 'list' });
  const closeBtn = h('button', {
    type: 'button',
    dataset: { tooltipKey: 'actions.dialog-close' },
    onclick: () => dialog.close(),
  }, t('common.close'));

  const dialog = h('dialog', { class: 'picker-dialog', 'aria-labelledby': 'symbol-picker-title' },
    h('div', { class: 'picker-header' },
      titleEl,
      closeBtn),
    h('div', { class: 'picker-controls' },
      searchInput,
      bgGroup),
    grid);

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  function syncBgButtons() {
    bgWhiteBtn.setAttribute('aria-pressed', String(!darkBg));
    bgBlackBtn.setAttribute('aria-pressed', String(darkBg));
    grid.classList.toggle('is-dark-bg', darkBg);
  }

  function applyStaticLabels() {
    titleEl.textContent = t('symbols.title');
    searchInput.placeholder = t('symbols.searchPlaceholder');
    searchInput.setAttribute('aria-label', t('symbols.searchAria'));
    bgGroup.setAttribute('aria-label', t('symbols.bgGroupAria'));
    bgWhiteBtn.textContent = t('symbols.bgWhite');
    bgBlackBtn.textContent = t('symbols.bgBlack');
    closeBtn.textContent = t('common.close');
  }

  function renderGrid() {
    const locale = getLocale();
    const items = searchSymbols(query, locale);
    if (!items.length) {
      grid.replaceChildren(h('p', { class: 'empty-hint wide' }, t('symbols.empty')));
      return;
    }
    grid.replaceChildren(...items.map((symbol) => {
      const symbolName = getSymbolName(symbol, locale);
      const img = h('img', {
        src: svgDataUrl(symbol.svgData),
        alt: '',
        width: 36,
        height: 36,
        draggable: false,
      });
      const label = t('symbols.insertAria', { name: symbolName });
      return h('button', {
        type: 'button',
        class: 'symbol-tile',
        role: 'listitem',
        title: t('symbols.insertTitle', { name: symbolName }),
        'aria-label': label,
        onclick: () => {
          onSelect({ ...symbol, name: symbolName, invert: darkBg, background: darkBg ? 'black' : 'white' });
          dialog.close();
        },
      },
      h('span', { class: 'symbol-preview' }, img),
      h('span', { class: 'symbol-name' }, symbolName));
    }));
  }

  document.body.append(dialog);

  return {
    open() {
      query = '';
      searchInput.value = '';
      applyStaticLabels();
      syncBgButtons();
      renderGrid();
      dialog.showModal();
      searchInput.focus();
    },
    close() {
      if (dialog.open) dialog.close();
    },
    refreshLocale() {
      applyStaticLabels();
      renderGrid();
    },
  };
}
