import { APP_NAME } from '../constants';
import { normalizeData } from './storage';
import { todayKey } from './date';

/** Download the full data set as a JSON file. */
export const exportToFile = (data) => {
  const payload = { app: APP_NAME, exportedAt: new Date().toISOString(), data };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `myday-backup-${todayKey()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

/** Read and validate a backup file. Resolves with normalized data. */
export const readImportFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const raw = parsed && parsed.data ? parsed.data : parsed;
        if (!raw || (!Array.isArray(raw.tasks) && !raw.reports)) {
          throw new Error('This file does not look like a MyDay backup.');
        }
        resolve(normalizeData(raw));
      } catch (err) {
        reject(err instanceof SyntaxError ? new Error('The file is not valid JSON.') : err);
      }
    };
    reader.readAsText(file);
  });

/**
 * Merge imported data into existing data. Tasks are merged by id (imported wins),
 * reports by date (imported wins), favourites are unioned. Nothing existing is deleted.
 */
export const mergeData = (current, incoming) => {
  const tasks = new Map(current.tasks.map((t) => [t.id, t]));
  incoming.tasks.forEach((t) => tasks.set(t.id, t));
  return {
    ...current,
    tasks: [...tasks.values()],
    reports: { ...current.reports, ...incoming.reports },
    favouriteQuotes: [...new Set([...current.favouriteQuotes, ...incoming.favouriteQuotes])],
    preferences: { ...current.preferences, ...incoming.preferences },
  };
};
