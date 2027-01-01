/** Tiny DOM helpers. Text always goes through textContent, never innerHTML. */
export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'class') node.className = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key in node && key !== 'list') node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

export const select = (options, value, onchange, props = {}) => {
  const node = h('select', { ...props, onchange: (e) => onchange(e.target.value) },
    options.map(([v, label]) => h('option', { value: v }, label)));
  node.value = value;
  return node;
};

export function toast(message, type = 'info', action = null) {
  const host = document.getElementById('toasts');
  const node = h('div', { class: `toast toast-${type}` }, h('span', {}, message));
  if (action?.label && typeof action.onClick === 'function') {
    const btn = h('button', {
      type: 'button',
      class: 'toast-action',
      onclick: (e) => {
        e.stopPropagation();
        node.remove();
        action.onClick();
      },
    }, action.label);
    node.append(btn);
  }
  node.addEventListener('click', () => node.remove());
  host.append(node);
  const timeout = type === 'error' ? 10_000 : (action ? 7000 : 4000);
  setTimeout(() => node.remove(), timeout);
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const isTextInput = (node) => Boolean(node)
  && (node.tagName === 'TEXTAREA' || node.isContentEditable
    || (node.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'range'].includes(node.type)));
