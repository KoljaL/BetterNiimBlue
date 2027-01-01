(() => {
  const key = 'bnb.theme';
  const root = document.documentElement;
  const preference = window.matchMedia('(prefers-color-scheme: dark)');
  let savedTheme = null;

  try {
    const stored = localStorage.getItem(key);
    if (stored === 'light' || stored === 'dark') savedTheme = stored;
  } catch (error) {
    console.warn('Darstellungseinstellung konnte nicht gelesen werden:', error);
  }

  function applyTheme() {
    const theme = savedTheme ?? (preference.matches ? 'dark' : 'light');
    root.dataset.theme = theme;
    const button = document.getElementById('theme-toggle');
    if (button) {
      const label = theme === 'dark' ? 'Hellmodus aktivieren' : 'Dunkelmodus aktivieren';
      button.setAttribute('aria-label', label);
      button.title = label;
    }
    const meta = document.querySelector?.('meta[name="theme-color"]');
    if (meta?.setAttribute) {
      meta.setAttribute('content', theme === 'dark' ? '#17121f' : '#4A2270');
    }
    const themeSelect = document.getElementById('theme-setting');
    if (themeSelect && themeSelect.tagName === 'SELECT') {
      themeSelect.value = savedTheme ?? 'system';
    }
  }

  function setChoice(choice) {
    if (choice === 'light' || choice === 'dark') savedTheme = choice;
    else savedTheme = null;
    applyTheme();
    try {
      if (savedTheme) localStorage.setItem(key, savedTheme);
      else localStorage.removeItem(key);
    } catch (error) {
      console.warn('Darstellungseinstellung konnte nicht gespeichert werden:', error);
    }
  }

  applyTheme();
  preference.addEventListener('change', () => {
    if (!savedTheme) applyTheme();
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return;
    savedTheme = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null;
    applyTheme();
  });
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('theme-toggle');
    applyTheme();
    button?.addEventListener('click', () => {
      setChoice(root.dataset.theme === 'dark' ? 'light' : 'dark');
    });
    const themeSelect = document.getElementById('theme-setting');
    if (themeSelect && themeSelect.tagName === 'SELECT') {
      themeSelect.addEventListener('change', () => setChoice(themeSelect.value));
    }
  });
})();
