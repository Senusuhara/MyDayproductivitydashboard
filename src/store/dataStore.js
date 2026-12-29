import reducer from './reducer';
import { applyMonths, diffMonths } from '../cloud/months';
import { isCloudConfigured } from '../cloud/config';
import { ACCOUNT_CHOICE_KEY, STORAGE_KEY } from '../constants';
import { createEmptyData, forgetMovedMarker, loadData, normalizeData, saveData } from '../utils/storage';

/**
 * Holds the app's data and sends each change to wherever it is kept:
 *
 *   'idle'  – an account is available but nobody is signed in; nothing is saved
 *   'local' – this browser's localStorage
 *   'cloud' – the signed-in user's Firestore (which also keeps an offline copy)
 *
 * Cloud writes happen inside dispatch, before any other event can run, so an
 * incoming cloud update always already contains this device's own changes.
 */
let data = loadData();
let mode = isCloudConfigured && localStorage.getItem(ACCOUNT_CHOICE_KEY) !== 'local' ? 'idle' : 'local';
let session = null; // the open cloud session, see cloud/client.js
let canSnapshot = mode === 'local';
let saveFailed = false;

const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

export const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const getData = () => data;
export const getCanSnapshot = () => canSnapshot;
export const getSaveFailed = () => saveFailed;

/* Settings are written after a short pause: the name field changes on every key press. */
const SETTINGS_DELAY_MS = 800;
let settingsTimer = null;
const settingsOf = ({ favouriteQuotes, preferences, meta }) => ({ favouriteQuotes, preferences, meta });
const flushSettings = () => {
  if (!settingsTimer) return Promise.resolve();
  clearTimeout(settingsTimer);
  settingsTimer = null;
  return session ? session.writeSettings(settingsOf(data)) : Promise.resolve();
};
const queueSettings = () => {
  clearTimeout(settingsTimer);
  settingsTimer = setTimeout(flushSettings, SETTINGS_DELAY_MS);
};

/** Apply a change. In cloud mode the promise resolves once the server has it. */
export function dispatch(action) {
  const prev = data;
  data = reducer(prev, action);
  if (data === prev) return Promise.resolve();

  let written = Promise.resolve();
  if (mode === 'local') {
    saveFailed = !saveData(data);
    forgetMovedMarker();
  } else if (mode === 'cloud') {
    written = session.writeMonths(diffMonths(prev, data));
    if (
      prev.favouriteQuotes !== data.favouriteQuotes ||
      prev.preferences !== data.preferences ||
      prev.meta !== data.meta
    ) {
      queueSettings();
    }
  }
  emit();
  return written;
}

/**
 * Freeze past days that have no report yet. In cloud mode the newest data is
 * fetched first. Otherwise a phone waking up after midnight could replace a
 * review written on another device with an automatic snapshot.
 */
export async function snapshotPastDays(today) {
  if (mode === 'cloud') {
    const current = session;
    try {
      const months = await current.fetchMonths();
      if (session !== current) return;
      data = applyMonths({ ...data, tasks: [], reports: {} }, months);
      emit();
    } catch {
      return; // offline: the next start or day change tries again
    }
  }
  dispatch({ type: 'SNAPSHOT_PAST_DAYS', today });
}

export function switchToLocal() {
  mode = 'local';
  session = null;
  data = loadData();
  canSnapshot = true;
  emit();
}

export function enterCloud(newSession) {
  mode = 'cloud';
  session = newSession;
  canSnapshot = false;
  // Keep this device's theme until the account's settings arrive.
  data = { ...createEmptyData(), preferences: loadData().preferences };
  emit();
}

export function leaveCloud() {
  flushSettings();
  mode = 'idle';
  session = null;
  canSnapshot = false;
  data = { ...createEmptyData(), preferences: data.preferences };
  emit();
}

export function receiveMonths(months) {
  if (mode !== 'cloud') return;
  data = applyMonths(data, months);
  emit();
}

export function receiveSettings(settings) {
  // Unsent edits on this device win: they are about to be written.
  if (mode !== 'cloud' || settingsTimer) return;
  data = { ...data, ...settingsOf(normalizeData(settings)) };
  emit();
}

/** Everything has been loaded from the server at least once. */
export function cloudIsCurrent({ hasSettings }) {
  if (!hasSettings) queueSettings(); // new account: store this device's preferences
  canSnapshot = true;
  emit();
}

export const flush = flushSettings;

window.addEventListener('pagehide', flushSettings);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushSettings();
});

// Keep tabs in sync if the app is open in more than one tab (the cloud does this itself).
window.addEventListener('storage', (e) => {
  if (mode !== 'local' || e.key !== STORAGE_KEY || !e.newValue) return;
  try {
    data = normalizeData(JSON.parse(e.newValue));
    emit();
  } catch {
    /* ignore malformed */
  }
});
