import { computed, readonly, shallowRef } from 'vue';

/**
 * Evento no estándar de Chromium que permite abrir el diálogo nativo de
 * instalación. Se define localmente porque no forma parte de lib.dom.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
}

type IosNavigator = Navigator & { standalone?: boolean };

// Estado compartido a nivel de aplicación: el navegador solo emite
// `beforeinstallprompt` una vez y puede hacerlo antes de montar el navbar.
const deferredPrompt = shallowRef<BeforeInstallPromptEvent | null>(null);
const installed = shallowRef(false);
const standalone = shallowRef(false);
const ios = shallowRef(false);
let initialized = false;

function detectIos(): boolean {
  const ua = navigator.userAgent;
  return (
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function detectStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as IosNavigator).standalone === true
  );
}

function handleBeforeInstallPrompt(event: Event) {
  // Evita el mini-aviso nativo para poder dispararlo desde nuestro botón.
  event.preventDefault();
  deferredPrompt.value = event as BeforeInstallPromptEvent;
}

function handleAppInstalled() {
  installed.value = true;
  deferredPrompt.value = null;
}

function handleDisplayModeChange(event: MediaQueryListEvent) {
  standalone.value = event.matches;
  if (event.matches) installed.value = true;
}

function ensureInitialized() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  standalone.value = detectStandalone();
  installed.value = standalone.value;
  ios.value = detectIos();

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('appinstalled', handleAppInstalled);
  window
    .matchMedia('(display-mode: standalone)')
    .addEventListener('change', handleDisplayModeChange);
}

/**
 * Expone el estado de instalación de la PWA y la acción para lanzar el
 * diálogo nativo. En iOS no existe `beforeinstallprompt`, por lo que el
 * consumidor debe mostrar instrucciones manuales cuando `isIos` es true.
 */
export function useInstallPrompt() {
  ensureInitialized();

  const isIos = readonly(ios);
  const canInstall = computed(
    () =>
      !standalone.value &&
      !installed.value &&
      (deferredPrompt.value !== null || ios.value),
  );

  async function promptInstall(): Promise<boolean> {
    const promptEvent = deferredPrompt.value;
    if (!promptEvent) return false;

    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      deferredPrompt.value = null;
      if (outcome === 'accepted') {
        installed.value = true;
        return true;
      }
      return false;
    } catch {
      deferredPrompt.value = null;
      return false;
    }
  }

  return { canInstall, isIos, promptInstall };
}
