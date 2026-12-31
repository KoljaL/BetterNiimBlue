export function isStandalone({ window = globalThis.window, navigator = globalThis.navigator } = {}) {
  const iosStandalone = navigator?.standalone === true;
  const standaloneQuery = window?.matchMedia?.('(display-mode: standalone)').matches === true;
  return iosStandalone || standaloneQuery;
}

export function fallbackInstallHint({ userAgent = '', isIos = /iPad|iPhone|iPod/i.test(userAgent), isMac = /Macintosh/i.test(userAgent) } = {}) {
  if (isIos) return 'Tippe in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“.';
  if (isMac) return 'Chrome/Edge: Öffne das Browsermenü und wähle „App installieren“ oder „Zum Dock hinzufügen“.';
  return 'Chrome/Edge: Öffne das Browsermenü und wähle „App installieren“. In anderen Browsern prüfe „Zum Startbildschirm hinzufügen“.';
}

export function initPwa({
  window = globalThis.window,
  document = globalThis.document,
  navigator = globalThis.navigator,
  toast = (message, type) => globalThis.console?.[type === 'error' ? 'error' : 'log']?.(message),
} = {}) {
  const button = document.getElementById('pwa-install');
  if (!button) return;

  let installPrompt = null;
  let installing = false;

  const updateStandalone = () => {
    button.hidden = isStandalone({ window, navigator });
  };
  updateStandalone();
  window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', updateStandalone);

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    installing = false;
    button.hidden = true;
    toast('BetterNiimBlue wurde installiert');
  });

  button.addEventListener('click', async () => {
    if (installing) return;
    if (!installPrompt) {
      toast(fallbackInstallHint({ userAgent: navigator?.userAgent ?? '' }));
      return;
    }
    installing = true;
    const prompt = installPrompt;
    installPrompt = null;
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice?.outcome === 'dismissed') {
        toast('Installation abgebrochen');
      }
    } catch (error) {
      toast(`Installation konnte nicht gestartet werden: ${error?.message ?? error}`, 'error');
    } finally {
      installing = false;
    }
  });

  const secureContext = window.isSecureContext !== false;
  const supported = secureContext
    && 'serviceWorker' in navigator
    && document.baseURI;
  if (!supported) return;

  const swUrl = new URL('./sw.js', document.baseURI);
  const scope = new URL('./', document.baseURI);
  navigator.serviceWorker.register(swUrl.href, { scope: scope.href }).catch((error) => {
    toast(`Service Worker konnte nicht registriert werden: ${error?.message ?? error}`, 'error');
  });
}
