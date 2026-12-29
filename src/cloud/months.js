/**
 * How MyDay data is laid out in Firestore:
 *
 *   users/{uid}/months/{YYYY-MM}  { tasks: { [id]: task }, reports: { [date]: report } }
 *   users/{uid}/settings/main     { favouriteQuotes, preferences, meta }
 *
 * One document per month keeps a year of history at about 12 reads per app start.
 * One document per task would use up the free daily read quota within a year or two.
 */
export const monthOf = (date) => (/^\d{4}-\d{2}/.test(date || '') ? date.slice(0, 7) : 'undated');

/**
 * The changes between two states as { [month]: { tasks, reports } }, where null
 * means "delete". Objects are compared by reference: the reducer only replaces
 * the ones it changes.
 */
export function diffMonths(prev, next) {
  const months = {};
  const put = (month, kind, key, value) => {
    months[month] ??= { tasks: {}, reports: {} };
    months[month][kind][key] = value;
  };

  if (prev.tasks !== next.tasks) {
    const before = new Map(prev.tasks.map((t) => [t.id, t]));
    next.tasks.forEach((t) => {
      const old = before.get(t.id);
      before.delete(t.id);
      if (old === t) return;
      if (old && monthOf(old.date) !== monthOf(t.date)) put(monthOf(old.date), 'tasks', t.id, null);
      put(monthOf(t.date), 'tasks', t.id, t);
    });
    before.forEach((t) => put(monthOf(t.date), 'tasks', t.id, null));
  }
  if (prev.reports !== next.reports) {
    Object.entries(next.reports).forEach(([date, r]) => {
      if (prev.reports[date] !== r) put(monthOf(date), 'reports', date, r);
    });
    Object.keys(prev.reports).forEach((date) => {
      if (!(date in next.reports)) put(monthOf(date), 'reports', date, null);
    });
  }
  return months;
}

/** Replace the given months in `state` with what the cloud holds (null = month removed). */
export function applyMonths(state, months) {
  const tasks = new Map(state.tasks.filter((t) => !(monthOf(t.date) in months)).map((t) => [t.id, t]));
  const reports = Object.fromEntries(Object.entries(state.reports).filter(([d]) => !(monthOf(d) in months)));
  Object.values(months).forEach((m) => {
    Object.values(m?.tasks || {}).forEach((t) => {
      if (!t?.id || !t.title) return;
      // Two devices moving one task to different months at once can leave two copies.
      const other = tasks.get(t.id);
      if (!other || (t.updatedAt || '') >= (other.updatedAt || '')) tasks.set(t.id, t);
    });
    Object.assign(reports, m?.reports || {});
  });
  return { ...state, tasks: [...tasks.values()], reports };
}
