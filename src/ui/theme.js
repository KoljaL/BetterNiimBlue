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
    button.addEventListener('click', () => {
      savedTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme();
      try {
        localStorage.setItem(key, savedTheme);
      } catch (error) {
        console.warn('Darstellungseinstellung konnte nicht gespeichert werden:', error);
      }
    });
  });
})();
