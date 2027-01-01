import { getHelpSections } from '../data/helpContent.js';
import { getLocale, t } from '../i18n/index.js';
import { h } from './dom.js';

function renderInline(content, locale) {
  return content.map((part) => {
    if (typeof part === 'string') return part;
    if (part.type === 'action') return h('strong', { class: 'help-action', dataset: part.id ? { helpActionId: part.id } : {} }, part.text);
    throw new Error(t('help.unknownInline', { type: part.type }, locale));
  });
}

export function renderHelpBlock(block, locale = getLocale()) {
  if (block.type === 'paragraph') return h('p', {}, renderInline(block.content, locale));
  if (block.type === 'list') {
    return h('ul', {}, block.items.map((item) => h('li', {}, renderInline(item, locale))));
  }
  throw new Error(t('help.unknownBlock', { type: block.type }, locale));
}

export function initHelp() {
  const dialog = document.getElementById('help-dialog');
  const toggle = document.getElementById('help-toggle');
  const content = document.getElementById('help-content');
  const nav = document.getElementById('help-nav');

  function render() {
    const locale = getLocale();
    const sections = getHelpSections(locale);
    content.replaceChildren();
    nav.replaceChildren();
    for (const { id, title, blocks } of sections) {
      const section = h('section', { id: `help-${id}`, class: 'help-section' },
        h('h3', {}, title), blocks.map((block) => renderHelpBlock(block, locale)));
      content.append(section);
      nav.append(h('button', {
        type: 'button',
        title: t('help.jumpTitle', { title }, locale),
        onclick: () => section.scrollIntoView({ behavior: 'auto', block: 'start' }),
      }, title));
    }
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
    render();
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

  render();
  return {
    refreshLocale: render,
  };
}
