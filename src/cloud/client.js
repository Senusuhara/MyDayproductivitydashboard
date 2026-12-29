/**
 * Everything that talks to Firebase. Loaded on demand (see AccountContext), so
 * the SDK is not downloaded unless accounts are set up.
 */
import { deleteApp, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  clearIndexedDbPersistence,
  collection,
  connectFirestoreEmulator,
  deleteField,
  doc,
  getDocsFromServer,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  terminate,
  waitForPendingWrites,
  writeBatch,
} from 'firebase/firestore';
import { firebaseConfig, useEmulator } from './config';

const app = initializeApp(firebaseConfig);
export const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
export const db = initializeFirestore(app, {
  ignoreUndefinedProperties: true,
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
if (useEmulator) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

const MESSAGES = {
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/user-not-found': 'Wrong email or password.',
  'auth/invalid-email': 'That email address is not valid.',
  'auth/email-already-in-use': 'There is already an account with this email. Sign in instead.',
  'auth/weak-password': 'Choose a longer password.',
  'auth/password-does-not-meet-requirements': 'Choose a stronger password.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
  'auth/operation-not-allowed': 'Email/Password sign-in is not turned on in the Firebase console.',
  'auth/admin-restricted-operation': 'New accounts are turned off for this app.',
  'permission-denied': 'The database refused access. Check that the rules from firestore.rules are published.',
  'resource-exhausted': 'The free daily limit was reached. Syncing continues tomorrow.',
};
export const explain = (err) => MESSAGES[err?.code] || err?.message || 'Something went wrong.';

export const watchUser = (fn) => onAuthStateChanged(auth, fn);
export const signIn = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const signUp = (email, password) => createUserWithEmailAndPassword(auth, email, password);
export const resetPassword = (email) => sendPasswordResetEmail(auth, email);

/** Live connection to one user's data. Callbacks: onMonths, onSettings, onStatus, onError. */
export function openSession(uid, { onMonths, onSettings, onStatus, onError }) {
  const monthsRef = collection(db, 'users', uid, 'months');
  const settingsRef = doc(db, 'users', uid, 'settings', 'main');
  const meta = { months: null, settings: null, hasSettings: false };
  const report = () => {
    if (!meta.months || !meta.settings) return;
    const parts = [meta.months, meta.settings];
    onStatus({
      pending: parts.some((m) => m.hasPendingWrites),
      fromCache: parts.some((m) => m.fromCache),
      hasSettings: meta.hasSettings,
    });
  };

  const options = { includeMetadataChanges: true };
  const stopMonths = onSnapshot(
    monthsRef,
    options,
    (snap) => {
      const changes = snap.docChanges();
      if (changes.length) {
        onMonths(Object.fromEntries(changes.map((c) => [c.doc.id, c.type === 'removed' ? null : c.doc.data()])));
      }
      meta.months = snap.metadata;
      report();
    },
    onError,
  );
  let lastSettings = null;
  const stopSettings = onSnapshot(
    settingsRef,
    options,
    (snap) => {
      const text = JSON.stringify(snap.data() ?? null);
      if (snap.exists() && text !== lastSettings) onSettings(snap.data());
      lastSettings = text;
      meta.settings = snap.metadata;
      meta.hasSettings = snap.exists();
      report();
    },
    onError,
  );

  // The server refusing a write is reported; being offline is not an error, the write waits.
  const commit = (batch) =>
    batch.commit().catch((err) => {
      onError(err);
      throw err;
    });
  const quietly = (promise) => {
    promise.catch(() => {}); // already reported; callers may still await it
    return promise;
  };
  const orDelete = (entries) =>
    Object.fromEntries(Object.entries(entries).map(([k, v]) => [k, v === null ? deleteField() : v]));

  return {
    writeMonths(months) {
      const ids = Object.keys(months);
      if (!ids.length) return Promise.resolve();
      const batch = writeBatch(db); // one batch, so moving a task between months is all or nothing
      ids.forEach((id) => {
        const { tasks, reports } = months[id];
        const change = {};
        if (Object.keys(tasks).length) change.tasks = orDelete(tasks);
        if (Object.keys(reports).length) change.reports = orDelete(reports);
        batch.set(doc(monthsRef, id), change, { merge: true });
      });
      return quietly(commit(batch));
    },
    writeSettings(settings) {
      const batch = writeBatch(db);
      batch.set(settingsRef, settings);
      return quietly(commit(batch));
    },
    /** A device that wants the morning quote; read by scripts/send-quotes.mjs. */
    saveDevice(id, device) {
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'devices', id), device, { merge: true });
      return commit(batch);
    },
    async fetchMonths() {
      const snap = await getDocsFromServer(monthsRef);
      return Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
    },
    close() {
      stopMonths();
      stopSettings();
    },
  };
}

/** True when every change made on this device has reached the server. */
export const everythingSent = (timeoutMs = 5000) =>
  Promise.race([
    waitForPendingWrites(db).then(() => true),
    new Promise((resolve) => {
      setTimeout(() => resolve(false), timeoutMs);
    }),
  ]);

/** Sign out and remove the account's offline copy from this device. */
export async function signOutAndForget() {
  await signOut(auth);
  await terminate(db);
  await clearIndexedDbPersistence(db).catch(() => {}); // refused while another tab is open
  await deleteApp(app);
}
