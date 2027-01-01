/** Template gallery modal with live SVG mini-previews, filters and local user templates. */
import { BUILT_IN_TEMPLATES, builtInTemplate, getTemplateName } from '../data/templates.js';
import { getLocale, t } from '../i18n/index.js';
import { validateTemplate } from '../model/schema.js';
import { mmToPx } from '../model/units.js';
import { buildScene, getDefaultServices } from '../render/scene.js';
import { renderScene, svgEl } from '../render/svgRenderer.js';
import {
  deleteUserTemplate, loadUserTemplates, saveUserTemplates, upsertUserTemplate,
} from '../state.js';
import { h, toast } from './dom.js';

const FILTER_IDS = ['all', 'single', 'double', 'user'];

function renderMiniPreview(template) {
  const scene = buildScene(template, {}, getDefaultServices());
  const radius = mmToPx(template.label.cornerRadiusMm ?? 0, template.label.dpi);
  const svg = svgEl('svg', {
    class: 'gallery-preview-svg',
    viewBox: `0 0 ${scene.widthPx} ${scene.heightPx}`,
    preserveAspectRatio: 'xMidYMid meet',
    'aria-hidden': 'true',
  });
  renderScene(svg, scene, template.label, radius);
  return svg;
}

function templateFormat(template) {
  if (template.layout?.mode === 'multiple'
    && template.layout.carrierWidthMm === 50
    && template.layout.carrierHeightMm === 30
    && template.label.widthMm === 25
    && template.label.heightMm === 30) {
    return 'double';
  }
  if (template.layout?.mode !== 'multiple'
    && template.label.widthMm === 50
    && template.label.heightMm === 30) {
    return 'single';
  }
  return 'other';
}

export function createTemplateGallery({ store, onLoad, storage = globalThis.localStorage }) {
  let filter = 'all';
  let userState = { items: [], invalidCount: 0 };
  let pendingOverwriteName = null;
  let pendingDeleteId = null;

  const titleEl = h('h2', { id: 'gallery-title' }, t('gallery.title'));
  const nameInput = h('input', {
    type: 'text',
    class: 'gallery-save-name',
    placeholder: t('gallery.namePlaceholder'),
    'aria-label': t('gallery.nameAria'),
    dataset: { tooltipKey: 'controls.gallerySaveName' },
    oninput: () => {
      pendingOverwriteName = null;
      syncConfirmBar();
    },
  });
  const saveBtn = h('button', {
    type: 'button',
    class: 'primary',
    dataset: { tooltipKey: 'actions.gallery-save' },
    onclick: () => requestSave(),
  }, t('gallery.saveCurrent'));
  const confirmBar = h('div', { class: 'gallery-confirm', hidden: true });
  const invalidNote = h('p', { class: 'warning', hidden: true });
  const grid = h('div', { class: 'gallery-grid' });

  const filterButtons = FILTER_IDS.map((id) => h('button', {
    type: 'button',
    class: 'filter-chip',
    dataset: { galleryFilter: id },
    'aria-pressed': String(filter === id),
    onclick: () => {
      filter = id;
      for (const btn of filterButtons) {
        btn.setAttribute('aria-pressed', String(btn.dataset.galleryFilter === filter));
      }
      renderGrid();
    },
  }, t(`gallery.filters.${id}`)));
  const filtersGroup = h('div', { class: 'gallery-filters', role: 'group', 'aria-label': t('gallery.filterGroupAria') }, ...filterButtons);

  const closeBtn = h('button', {
    type: 'button',
    dataset: { tooltipKey: 'actions.dialog-close' },
    onclick: () => dialog.close(),
  }, t('common.close'));
  const dialog = h('dialog', { class: 'gallery-dialog', 'aria-labelledby': 'gallery-title' },
    h('div', { class: 'picker-header' },
      titleEl,
      closeBtn),
    h('div', { class: 'gallery-save-bar' },
      nameInput,
      saveBtn),
    confirmBar,
    invalidNote,
    filtersGroup,
    grid);

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  function applyStaticLabels() {
    titleEl.textContent = t('gallery.title');
    nameInput.placeholder = t('gallery.namePlaceholder');
    nameInput.setAttribute('aria-label', t('gallery.nameAria'));
    saveBtn.textContent = t('gallery.saveCurrent');
    closeBtn.textContent = t('common.close');
    filtersGroup.setAttribute('aria-label', t('gallery.filterGroupAria'));
    for (const btn of filterButtons) {
      btn.textContent = t(`gallery.filters.${btn.dataset.galleryFilter}`);
    }
    syncInvalidNote();
    syncConfirmBar();
  }

  function syncInvalidNote() {
    if (userState.invalidCount > 0) {
      invalidNote.hidden = false;
      invalidNote.textContent = t('gallery.invalidSkipped', { count: userState.invalidCount });
    } else {
      invalidNote.hidden = true;
      invalidNote.textContent = '';
    }
  }

  function refreshUserTemplates() {
    userState = loadUserTemplates(storage);
    syncInvalidNote();
  }

  function syncConfirmBar() {
    if (pendingOverwriteName) {
      confirmBar.hidden = false;
      confirmBar.replaceChildren(
        h('span', {}, t('gallery.existsPrompt', { name: pendingOverwriteName })),
        h('button', {
          type: 'button',
          class: 'primary',
          dataset: { tooltipKey: 'actions.gallery-overwrite' },
          onclick: () => commitSave(pendingOverwriteName),
        }, t('common.overwrite')),
        h('button', {
          type: 'button',
          dataset: { tooltipKey: 'actions.gallery-cancel-overwrite' },
          onclick: () => {
            pendingOverwriteName = null;
            syncConfirmBar();
          },
        }, t('common.cancel')),
      );
      return;
    }
    confirmBar.hidden = true;
    confirmBar.replaceChildren();
  }

  function commitSave(name) {
    try {
      const result = upsertUserTemplate(userState.items, name, store.state.template);
      if (!saveUserTemplates(storage, result.items)) {
        toast(t('gallery.storageFull'), 'error');
        return;
      }
      userState.items = result.items;
      pendingOverwriteName = null;
      nameInput.value = '';
      syncConfirmBar();
      renderGrid();
      toast(t(result.replaced ? 'gallery.overwritten' : 'gallery.saved', { name: result.entry.name }));
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  function requestSave() {
    const cleanName = nameInput.value.trim();
    if (!cleanName) {
      toast(t('gallery.enterName'), 'error');
      nameInput.focus();
      return;
    }
    const exists = userState.items.some((entry) => entry.name.toLowerCase() === cleanName.toLowerCase());
    if (exists) {
      pendingOverwriteName = cleanName;
      syncConfirmBar();
      return;
    }
    commitSave(cleanName);
  }

  function loadEntry(name, template) {
    try {
      const validated = validateTemplate(structuredClone(template));
      onLoad(validated, name);
      dialog.close();
    } catch (e) {
      toast(t('gallery.invalidTemplate', { name, error: e.message }), 'error');
    }
  }

  function buildCard({ name, subtitle, template, isUser, id }) {
    const deleting = isUser && pendingDeleteId === id;
    let previewNode;
    try {
      previewNode = renderMiniPreview(template);
    } catch {
      previewNode = h('div', { class: 'empty-hint' }, t('gallery.previewUnavailable'));
    }
    const loadAria = t('gallery.loadAria', { name });
    return h('div', { class: 'gallery-card' },
      h('button', {
        type: 'button',
        class: 'gallery-preview-btn',
        'aria-label': loadAria,
        title: loadAria,
        onclick: () => loadEntry(name, template),
      }, previewNode),
      h('div', { class: 'gallery-card-meta' },
        h('strong', { class: 'gallery-card-title' }, name),
        h('span', { class: 'gallery-card-sub' }, subtitle)),
      h('div', { class: 'gallery-card-actions' },
        h('button', {
          type: 'button',
          class: 'primary',
          dataset: { tooltipKey: 'actions.gallery-load' },
          onclick: () => loadEntry(name, template),
        }, t('common.load')),
        isUser && !deleting && h('button', {
          type: 'button',
          class: 'danger',
          'aria-label': t('gallery.deleteAria', { name }),
          dataset: { tooltipKey: 'actions.gallery-delete' },
          onclick: () => {
            pendingDeleteId = id;
            renderGrid();
          },
        }, t('common.delete')),
        deleting && h('button', {
          type: 'button',
          class: 'danger',
          dataset: { tooltipKey: 'actions.gallery-delete-confirm' },
          onclick: () => {
            const next = deleteUserTemplate(userState.items, id);
            if (!saveUserTemplates(storage, next)) {
              toast(t('gallery.deleteStorageError'), 'error');
              return;
            }
            userState.items = next;
            pendingDeleteId = null;
            renderGrid();
            toast(t('gallery.deleted', { name }));
          },
        }, t('common.confirmDelete')),
        deleting && h('button', {
          type: 'button',
          dataset: { tooltipKey: 'actions.gallery-cancel-delete' },
          onclick: () => {
            pendingDeleteId = null;
            renderGrid();
          },
        }, t('common.cancel'))));
  }

  function renderGrid() {
    const locale = getLocale();
    const cards = [];
    if (filter !== 'user') {
      for (const entry of BUILT_IN_TEMPLATES) {
        if (filter !== 'all' && entry.format !== filter) continue;
        try {
          const template = validateTemplate(builtInTemplate(entry));
          cards.push(buildCard({
            id: entry.id,
            name: getTemplateName(entry, locale),
            subtitle: t(entry.format === 'double' ? 'gallery.subtitleDouble' : 'gallery.subtitleSingle', {}, locale),
            template,
            isUser: false,
          }));
        } catch {
          // Skip invalid built-in entry gracefully.
        }
      }
    }
    if (filter === 'all' || filter === 'user' || filter === 'single' || filter === 'double') {
      for (const entry of userState.items) {
        const format = templateFormat(entry.template);
        if (filter === 'single' && format !== 'single') continue;
        if (filter === 'double' && format !== 'double') continue;
        const sizeLabel = entry.template.layout?.mode === 'multiple'
          ? t('gallery.sizeMultiple', {
            rows: entry.template.layout.rows,
            columns: entry.template.layout.columns,
            w: entry.template.layout.carrierWidthMm,
            h: entry.template.layout.carrierHeightMm,
          }, locale)
          : t('gallery.sizeSingle', {
            w: entry.template.label.widthMm,
            h: entry.template.label.heightMm,
          }, locale);
        cards.push(buildCard({
          id: entry.id,
          name: entry.name,
          subtitle: t('gallery.subtitleUser', { size: sizeLabel }, locale),
          template: entry.template,
          isUser: true,
        }));
      }
    }
    if (!cards.length) {
      grid.replaceChildren(h('p', { class: 'empty-hint wide' },
        t(filter === 'user' ? 'gallery.emptyUser' : 'gallery.emptyFilter', {}, locale)));
      return;
    }
    grid.replaceChildren(...cards);
  }

  document.body.append(dialog);

  return {
    open() {
      pendingOverwriteName = null;
      pendingDeleteId = null;
      applyStaticLabels();
      refreshUserTemplates();
      renderGrid();
      dialog.showModal();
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
