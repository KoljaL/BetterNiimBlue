const VIEW_LABELS = {
  edit: 'Entwurfswerkzeuge',
  sim: 'Simulationswerkzeuge',
  batch: 'Serienwerkzeuge',
};

export function syncToolbarView(toolbar, view, splitView = false) {
  for (const group of toolbar.querySelectorAll('[data-toolbar-view]')) {
    const groupView = group.dataset.toolbarView;
    const active = groupView === 'sim'
      ? view === 'sim' || (splitView && view === 'edit')
      : groupView === view;
    group.hidden = !active;
  }
  toolbar.setAttribute('aria-label', VIEW_LABELS[view] ?? 'Werkzeuge');
}
