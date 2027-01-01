import { t } from '../i18n/index.js';

const VIEW_LABEL_KEYS = {
  edit: 'toolbar.ariaEdit',
  sim: 'toolbar.ariaSim',
  batch: 'toolbar.ariaBatch',
};

export function syncToolbarView(toolbar, view, splitView = false, locale) {
  for (const group of toolbar.querySelectorAll('[data-toolbar-view]')) {
    const groupView = group.dataset.toolbarView;
    const active = groupView === 'sim'
      ? view === 'sim' || (splitView && view === 'edit')
      : groupView === view;
    group.hidden = !active;
  }
  const key = VIEW_LABEL_KEYS[view] ?? 'toolbar.ariaDefault';
  toolbar.setAttribute('aria-label', t(key, {}, locale));
}
