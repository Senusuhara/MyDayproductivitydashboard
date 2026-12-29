/**
 * Install and offline support. Module-level on purpose: Chrome can fire
 * `beforeinstallprompt` before React has mounted.
 */
let installPrompt = null;
let waitingWorker = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

export const subscribePwa = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const getInstallPrompt = () => installPrompt;
export const getWaitingWorker = () => waitingWorker;

export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

/** iPadOS identifies itself as a Mac, so touch support tells them apart. */
export const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

export async function promptInstall() {
  if (!installPrompt) return false;
  const event = installPrompt;
  installPrompt = null; // the browser allows each prompt to be used once
  notify();
  event.prompt();
  const { outcome } = await event.userChoice;
  return outcome === 'accepted';
}

/** Switch to the downloaded version and reload. */
export function applyUpdate() {
  if (!waitingWorker) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
  waitingWorker.postMessage('SKIP_WAITING');
}

async function registerServiceWorker() {
  const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });

  const markWaiting = () => {
    // Without a controller this is the very first install, not an update.
    if (!registration.waiting || !navigator.serviceWorker.controller) return;
    waitingWorker = registration.waiting;
    notify();
  };
  markWaiting();
  registration.addEventListener('updatefound', () => {
    registration.installing?.addEventListener('statechange', markWaiting);
  });

  // Installed apps are usually resumed rather than reloaded, so check on return.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') registration.update().catch(() => {});
  });
}

export function initPwa() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    notify();
  });
  // Production only: a caching worker would get in the way of `npm run dev`.
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    registerServiceWorker().catch((err) => console.warn('MyDay: offline support unavailable', err));
  }
}
