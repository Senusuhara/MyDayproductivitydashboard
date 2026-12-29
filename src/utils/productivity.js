import { PRIORITIES } from '../constants';
import { fromKey, lastNDays, todayKey, DATE_FORMAT } from './date';

/** Tasks belonging to a given date key. */
export const tasksForDate = (tasks, key) => tasks.filter((t) => t.date === key);

/**
 * Productivity score (0-100): priority-weighted completion rate.
 * High = 3, Medium = 2, Low = 1. Returns null when there are no tasks.
 */
export const computeScore = (tasks) => {
  if (!tasks.length) return null;
  let total = 0;
  let done = 0;
  tasks.forEach((t) => {
    const w = PRIORITIES[t.priority]?.weight ?? 1;
    total += w;
    if (t.completed) done += w;
  });
  return Math.round((done / total) * 100);
};

export const dayStats = (tasks, key) => {
  const list = tasksForDate(tasks, key);
  const completed = list.filter((t) => t.completed).length;
  return {
    date: key,
    total: list.length,
    completed,
    pending: list.length - completed,
    score: computeScore(list),
    highPending: list.filter((t) => !t.completed && t.priority === 'high').length,
  };
};

/**
 * The score for a day: a saved report wins (it is the historical record),
 * otherwise it is computed live from tasks.
 */
export const scoreForDay = (tasks, reports, key) => {
  const r = reports[key];
  if (r && typeof r.score === 'number') return r.score;
  return computeScore(tasksForDate(tasks, key));
};

export const scoreLabel = (score) => {
  if (score == null) return { text: 'No tasks', color: 'default' };
  if (score >= 90) return { text: 'Outstanding', color: 'green' };
  if (score >= 70) return { text: 'Productive', color: 'lime' };
  if (score >= 40) return { text: 'Getting there', color: 'gold' };
  return { text: 'Needs focus', color: 'red' };
};

/**
 * Banner colour for a score, using the same limits as scoreLabel. Every shade is
 * dark enough for white text. No tasks yet keeps the normal green.
 */
export const scoreGradient = (score) => {
  if (score == null) return 'var(--myday-gradient)';
  if (score >= 90) return 'linear-gradient(135deg, #14532d 0%, #15803d 55%, #0f766e 100%)';
  if (score >= 70) return 'var(--myday-gradient)';
  if (score >= 40) return 'linear-gradient(135deg, #92400e 0%, #b45309 55%, #a16207 100%)';
  return 'linear-gradient(135deg, #991b1b 0%, #b91c1c 55%, #c2410c 100%)';
};

/** Consecutive days (ending today, or yesterday if today is not yet met) reaching `goal`. */
export const computeStreak = (tasks, reports, goal) => {
  let streak = 0;
  let cursor = fromKey(todayKey());
  const todayScore = scoreForDay(tasks, reports, cursor.format(DATE_FORMAT));
  if (todayScore == null || todayScore < goal) cursor = cursor.subtract(1, 'day');
  for (let i = 0; i < 3650; i += 1) {
    const s = scoreForDay(tasks, reports, cursor.format(DATE_FORMAT));
    if (s == null || s < goal) break;
    streak += 1;
    cursor = cursor.subtract(1, 'day');
  }
  return streak;
};

/** Series of the last `n` days for charts. */
export const seriesForDays = (tasks, reports, n) =>
  lastNDays(n).map((key) => {
    const s = dayStats(tasks, key);
    const r = reports[key];
    return {
      date: key,
      label: fromKey(key).format('D MMM'),
      total: r?.totalTasks ?? s.total,
      completed: r?.completedTasks ?? s.completed,
      score: scoreForDay(tasks, reports, key),
    };
  });

/** Build a report snapshot from the current task list. */
export const buildReportStats = (tasks, key) => {
  const s = dayStats(tasks, key);
  return { totalTasks: s.total, completedTasks: s.completed, score: s.score };
};
