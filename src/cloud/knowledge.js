/**
 * Learning progress in Firestore, inside the signed-in account:
 *
 *   users/{uid}/knowledge/main        { answered, marked, favourites }
 *   users/{uid}/knowledge/{YYYY-MM}   { days, quizzes, answered (questions about that month's news) }
 *
 * What keeps growing goes into monthly documents. Counters use increments and everything
 * is merged, so two devices practising at the same time both count.
 */
import { collection, deleteField, doc, increment, onSnapshot, writeBatch } from 'firebase/firestore';
import { auth, db, explain } from './client';
import { isNewsId, newsMonth } from '../utils/knowledge';

export { explain };

const root = () => collection(db, 'users', auth.currentUser.uid, 'knowledge');

export function openProgress({ onProgress, onError }) {
  return onSnapshot(
    root(),
    (snap) => {
      const all = { answered: {}, marked: {}, favourites: {}, days: {}, quizzes: {} };
      snap.docs.forEach((d) => {
        const data = d.data();
        Object.keys(all).forEach((key) => Object.assign(all[key], data[key]));
      });
      onProgress(all);
    },
    onError,
  );
}

const commit = (changes) => {
  const batch = writeBatch(db);
  Object.entries(changes).forEach(([id, change]) => batch.set(doc(root(), id), change, { merge: true }));
  return batch.commit();
};

export function saveAnswers(results, date) {
  const changes = { [date.slice(0, 7)]: { days: { [date]: { n: increment(results.length), c: increment(results.filter((r) => r.ok).length) } } } };
  results.forEach(({ id, ok }) => {
    const target = isNewsId(id) ? newsMonth(id) : 'main';
    changes[target] ||= {};
    changes[target].answered ||= {};
    changes[target].answered[id] = { r: increment(ok ? 1 : 0), w: increment(ok ? 0 : 1), ok, at: date };
  });
  return commit(changes);
}

export const saveQuiz = (id, quiz, date) => commit({ [date.slice(0, 7)]: { quizzes: { [id]: quiz } } });
export const saveRead = (date) => commit({ [date.slice(0, 7)]: { days: { [date]: { read: true } } } });
/** kind: 'marked' | 'favourites'; value null removes it. */
export const saveFlag = (kind, id, value) => commit({ main: { [kind]: { [id]: value ?? deleteField() } } });
