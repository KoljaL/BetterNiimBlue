/** Template gallery modal with live SVG mini-previews, filters and local user templates. */
import { BUILT_IN_TEMPLATES, builtInTemplate } from '../data/templates.js';
import { validateTemplate } from '../model/schema.js';
import { mmToPx } from '../model/units.js';
import { buildScene, getDefaultServices } from '../render/scene.js';
import { renderScene, svgEl } from '../render/svgRenderer.js';
import {
  deleteUserTemplate, loadUserTemplates, saveUserTemplates, upsertUserTemplate,
} from '../state.js';
import { h, toast } from './dom.js';

const FILTERS = [
  ['all', 'Alle'],
  ['single', '50 × 30'],
  ['double', '2 × 25 × 30'],
  ['user', 'Eigene'],
];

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

  const nameInput = h('input', {
    type: 'text',
    class: 'gallery-save-name',
    placeholder: 'Name für eigene Vorlage …',
    'aria-label': 'Name für eigene Vorlage',
    oninput: () => {
      pendingOverwriteName = null;
      syncConfirmBar();
    },
  });
  const saveBtn = h('button', {
    type: 'button',
    class: 'primary',
    onclick: () => requestSave(),
  }, 'Aktuelle Vorlage speichern');
  const confirmBar = h('div', { class: 'gallery-confirm', hidden: true });
  const invalidNote = h('p', { class: 'warning', hidden: true });
  const grid = h('div', { class: 'gallery-grid' });

  const filterButtons = FILTERS.map(([id, label]) => h('button', {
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
  }, label));

  const closeBtn = h('button', { type: 'button', onclick: () => dialog.close() }, 'Schließen');
  const dialog = h('dialog', { class: 'gallery-dialog', 'aria-labelledby': 'gallery-title' },
    h('div', { class: 'picker-header' },
      h('h2', { id: 'gallery-title' }, 'Vorlagen-Galerie'),
      closeBtn),
    h('div', { class: 'gallery-save-bar' },
      nameInput,
      saveBtn),
    confirmBar,
    invalidNote,
    h('div', { class: 'gallery-filters', role: 'group', 'aria-label': 'Vorlagen filtern' }, ...filterButtons),
    grid);

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  function refreshUserTemplates() {
    userState = loadUserTemplates(storage);
    if (userState.invalidCount > 0) {
      invalidNote.hidden = false;
      invalidNote.textContent = `${userState.invalidCount} ungültige gespeicherte Vorlage(n) wurden übersprungen.`;
    } else {
      invalidNote.hidden = true;
      invalidNote.textContent = '';
    }
  }

  function syncConfirmBar() {
    if (pendingOverwriteName) {
      confirmBar.hidden = false;
      confirmBar.replaceChildren(
        h('span', {}, `Vorlage „${pendingOverwriteName}“ existiert bereits. Überschreiben?`),
        h('button', {
          type: 'button',
          class: 'primary',
          onclick: () => commitSave(pendingOverwriteName),
        }, 'Überschreiben'),
        h('button', {
          type: 'button',
          onclick: () => {
            pendingOverwriteName = null;
            syncConfirmBar();
          },
        }, 'Abbrechen'),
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
        toast('LocalStorage ist voll oder gesperrt – Vorlage konnte nicht lokal gespeichert werden. Bitte als JSON exportieren.', 'error');
        return;
      }
      userState.items = result.items;
      pendingOverwriteName = null;
      nameInput.value = '';
      syncConfirmBar();
      renderGrid();
      toast(result.replaced ? `Vorlage „${result.entry.name}“ überschrieben` : `Vorlage „${result.entry.name}“ gespeichert`);
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  function requestSave() {
    const cleanName = nameInput.value.trim();
    if (!cleanName) {
      toast('Bitte einen Namen für die Vorlage eingeben', 'error');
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
      toast(`Vorlage „${name}“ ist ungültig: ${e.message}`, 'error');
    }
  }

  function buildCard({ name, subtitle, template, isUser, id }) {
    const deleting = isUser && pendingDeleteId === id;
    let previewNode;
    try {
      previewNode = renderMiniPreview(template);
    } catch {
      previewNode = h('div', { class: 'empty-hint' }, 'Vorschau nicht verfügbar');
    }
    return h('div', { class: 'gallery-card' },
      h('button', {
        type: 'button',
        class: 'gallery-preview-btn',
        'aria-label': `Vorlage „${name}“ laden`,
        title: `Vorlage „${name}“ laden`,
        onclick: () => loadEntry(name, template),
      }, previewNode),
      h('div', { class: 'gallery-card-meta' },
        h('strong', { class: 'gallery-card-title' }, name),
        h('span', { class: 'gallery-card-sub' }, subtitle)),
      h('div', { class: 'gallery-card-actions' },
        h('button', {
          type: 'button',
          class: 'primary',
          onclick: () => loadEntry(name, template),
        }, 'Laden'),
        isUser && !deleting && h('button', {
          type: 'button',
          class: 'danger',
          'aria-label': `Eigene Vorlage „${name}“ löschen`,
          onclick: () => {
            pendingDeleteId = id;
            renderGrid();
          },
        }, 'Löschen'),
        deleting && h('button', {
          type: 'button',
          class: 'danger',
          onclick: () => {
            const next = deleteUserTemplate(userState.items, id);
            if (!saveUserTemplates(storage, next)) {
              toast('Vorlage konnte nicht gelöscht werden (LocalStorage gesperrt).', 'error');
              return;
            }
            userState.items = next;
            pendingDeleteId = null;
            renderGrid();
            toast(`Vorlage „${name}“ gelöscht`);
          },
        }, 'Wirklich löschen?'),
        deleting && h('button', {
          type: 'button',
          onclick: () => {
            pendingDeleteId = null;
            renderGrid();
          },
        }, 'Abbrechen')));
  }

  function renderGrid() {
    const cards = [];
    if (filter !== 'user') {
      for (const entry of BUILT_IN_TEMPLATES) {
        if (filter !== 'all' && entry.format !== filter) continue;
        try {
          const template = validateTemplate(builtInTemplate(entry));
          cards.push(buildCard({
            id: entry.id,
            name: entry.name,
            subtitle: entry.format === 'double' ? '2 × 25 × 30 mm · Standard' : '50 × 30 mm · Standard',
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
          ? `${entry.template.layout.rows}×${entry.template.layout.columns} auf ${entry.template.layout.carrierWidthMm}×${entry.template.layout.carrierHeightMm} mm`
          : `${entry.template.label.widthMm} × ${entry.template.label.heightMm} mm`;
        cards.push(buildCard({
          id: entry.id,
          name: entry.name,
          subtitle: `${sizeLabel} · Eigene`,
          template: entry.template,
          isUser: true,
        }));
      }
    }
    if (!cards.length) {
      grid.replaceChildren(h('p', { class: 'empty-hint wide' },
        filter === 'user'
          ? 'Noch keine eigenen Vorlagen gespeichert.'
          : 'Keine Vorlagen entsprechen diesem Filter.'));
      return;
    }
    grid.replaceChildren(...cards);
  }

  document.body.append(dialog);

  return {
    open() {
      pendingOverwriteName = null;
      pendingDeleteId = null;
      syncConfirmBar();
      refreshUserTemplates();
      renderGrid();
      dialog.showModal();
    },
    close() {
      if (dialog.open) dialog.close();
    },
  };
}
