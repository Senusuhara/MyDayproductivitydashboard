/**
 * Income, expenses and house savings in Firestore, inside the signed-in account:
 *
 *   users/{uid}/settings/money     { people: { a, b }, house, categories }
 *   users/{uid}/money/{YYYY-MM}    { entries: { [id]: entry } }
 *
 * Entries are grouped by month for the same reason as tasks (see months.js). House savings
 * are entries too, with their own type, so one transaction can never be counted twice.
 */
import { collection, deleteField, doc, onSnapshot, setDoc, writeBatch } from 'firebase/firestore';
import { auth, db, explain } from './client';
import { monthOf } from './months';

export { explain };

const settingsRef = () => doc(db, 'users', auth.currentUser.uid, 'settings', 'money');
const monthsRef = () => collection(db, 'users', auth.currentUser.uid, 'money');

/** Months arrive as { [month]: { entries } }; settings are null when nothing was set up yet. */
export function openMoney({ onSettings, onMonths, onError }) {
  const stops = [
    // Metadata changes tell when the server confirms what the offline copy said.
    onSnapshot(
      settingsRef(),
      { includeMetadataChanges: true },
      (snap) => onSettings(snap.data() ?? null, snap.metadata.fromCache),
      onError,
    ),
    onSnapshot(monthsRef(), (snap) => onMonths(Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]))), onError),
  ];
  return () => stops.forEach((stop) => stop());
}

/** Merged into what is there, so two devices changing different things don't undo each other. */
export const saveSettings = (changes) => setDoc(settingsRef(), changes, { merge: true });

/** Add or replace an entry. `previous` is needed when its month may have changed. */
export function writeEntry(entry, previous) {
  const months = monthsRef();
  const batch = writeBatch(db); // moving between months is all or nothing
  if (previous && monthOf(previous.date) !== monthOf(entry.date)) {
    batch.set(doc(months, monthOf(previous.date)), { entries: { [entry.id]: deleteField() } }, { merge: true });
  }
  batch.set(doc(months, monthOf(entry.date)), { entries: { [entry.id]: entry } }, { merge: true });
  return batch.commit();
}

export const removeEntry = (entry) =>
  setDoc(doc(monthsRef(), monthOf(entry.date)), { entries: { [entry.id]: deleteField() } }, { merge: true });
