(() => {
  const key = 'bnb.theme';
  const settingsKey = 'bnb.settings';
  const root = document.documentElement;
  const preference = window.matchMedia('(prefers-color-scheme: dark)');
  let savedTheme = null;

  const TEXT = {
    en: {
      lightLabel: 'Enable light mode',
      darkLabel: 'Enable dark mode',
      readWarn: 'Could not read appearance setting:',
      saveWarn: 'Could not save appearance setting:',
      settingsReadWarn: 'Could not read language setting:',
    },
    de: {
      lightLabel: 'Hellmodus aktivieren',
      darkLabel: 'Dunkelmodus aktivieren',
      readWarn: 'Darstellungseinstellung konnte nicht gelesen werden:',
      saveWarn: 'Darstellungseinstellung konnte nicht gespeichert werden:',
      settingsReadWarn: 'Spracheinstellung konnte nicht gelesen werden:',
    },
  };

  function normalizeLocale(value) {
    if (typeof value !== 'string') return null;
    const lower = value.trim().toLowerCase();
    if (lower === 'de' || lower.startsWith('de-')) return 'de';
    if (lower === 'en' || lower.startsWith('en-')) return 'en';
    return null;
  }

  function detectLocale() {
    const langAttr = normalizeLocale(root?.lang);
    let stored = null;
    try {
      const raw = localStorage.getItem(settingsKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.language === 'en' || parsed.language === 'de')) {
          stored = parsed.language;
        }
      }
    } catch (error) {
      const fallback = TEXT[langAttr || 'en'];
      console.warn(fallback.settingsReadWarn, error);
    }
    if (stored) return stored;
    const list = [];
    if (typeof navigator !== 'undefined') {
      if (Array.isArray(navigator.languages)) list.push(...navigator.languages);
      if (typeof navigator.language === 'string') list.push(navigator.language);
    }
    for (const candidate of list) {
      const lower = typeof candidate === 'string' ? candidate.trim().toLowerCase() : '';
      if (!lower) continue;
      return lower === 'de' || lower.startsWith('de-') ? 'de' : 'en';
    }
    return 'en';
  }

  function copyFor(locale) {
    return TEXT[locale === 'de' ? 'de' : 'en'];
  }

  try {
    const stored = localStorage.getItem(key);
    if (stored === 'light' || stored === 'dark') savedTheme = stored;
  } catch (error) {
    console.warn(copyFor(detectLocale()).readWarn, error);
  }

  function applyTheme(explicitLocale) {
    const theme = savedTheme ?? (preference.matches ? 'dark' : 'light');
    const locale = normalizeLocale(explicitLocale) || detectLocale();
    const copy = copyFor(locale);
    root.dataset.theme = theme;
    const button = document.getElementById('theme-toggle');
    if (button) {
      const label = theme === 'dark' ? copy.lightLabel : copy.darkLabel;
      button.setAttribute('aria-label', label);
      button.dataset.tooltipKey = theme === 'dark' ? 'dynamic.themeToggleLight' : 'dynamic.themeToggleDark';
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
      console.warn(copyFor(detectLocale()).saveWarn, error);
    }
  }

  globalThis.__bnbTheme = {
    refresh(locale) {
      applyTheme(locale);
    },
  };

  applyTheme();
  preference.addEventListener('change', () => {
    if (!savedTheme) applyTheme();
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== settingsKey && event.key !== null) return;
    if (event.key === key || event.key === null) {
      const raw = event.key === null ? (() => {
        try {
          return localStorage.getItem(key);
        } catch {
          return null;
        }
      })() : event.newValue;
      savedTheme = raw === 'light' || raw === 'dark' ? raw : null;
    }
    let nextLocale;
    if (event.key === settingsKey && typeof event.newValue === 'string') {
      try {
        const parsed = JSON.parse(event.newValue);
        if (parsed && (parsed.language === 'en' || parsed.language === 'de')) {
          nextLocale = parsed.language;
        }
      } catch {
        // Ignore invalid JSON from other tabs.
      }
    }
    applyTheme(nextLocale);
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
