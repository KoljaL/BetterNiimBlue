import { helpSections } from '../data/helpContent.js';
import { h } from './dom.js';

function renderInline(content) {
  return content.map((part) => {
    if (typeof part === 'string') return part;
    if (part.type === 'action') return h('strong', { class: 'help-action' }, part.text);
    throw new Error(`Unbekannter Hilfe-Inlinetyp: ${part.type}`);
  });
}

export function renderHelpBlock(block) {
  if (block.type === 'paragraph') return h('p', {}, renderInline(block.content));
  if (block.type === 'list') {
    return h('ul', {}, block.items.map((item) => h('li', {}, renderInline(item))));
  }
  throw new Error(`Unbekannter Hilfeblock: ${block.type}`);
}

export function initHelp() {
  const dialog = document.getElementById('help-dialog');
  const toggle = document.getElementById('help-toggle');
  const content = document.getElementById('help-content');
  const nav = document.getElementById('help-nav');
  for (const { id, title, blocks } of helpSections) {
    const section = h('section', { id: `help-${id}`, class: 'help-section' },
      h('h3', {}, title), blocks.map(renderHelpBlock));
    content.append(section);
    nav.append(h('button', {
      type: 'button', title: `Springt in dieser Anleitung zum Abschnitt „${title}“, ohne die Hilfe zu schließen.`,
      onclick: () => section.scrollIntoView({ behavior: 'auto', block: 'start' }),
    }, title));
  }
  function close() {
    if (dialog.classList.contains('closing')) return;
    dialog.classList.add('closing');
    const finish = () => {
      dialog.close();
      dialog.classList.remove('closing');
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
    else {
      const animations = dialog.getAnimations();
      Promise.all(animations.map((animation) => animation.finished.catch((error) => {
        if (error.name !== 'AbortError') throw error;
      }))).then(finish);
    }
  }
  toggle.addEventListener('click', () => {
    dialog.showModal();
    toggle.setAttribute('aria-expanded', 'true');
    content.scrollTop = 0;
  });
  document.getElementById('help-close').addEventListener('click', close);
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  });
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
  dialog.addEventListener('click', (event) => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right
      || event.clientY < rect.top || event.clientY > rect.bottom)) close();
  });
  dialog.addEventListener('close', () => {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
  });
}
