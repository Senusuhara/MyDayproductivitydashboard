import { ENTRIES, QUESTIONS } from './bank.js';

/**
 * What to show on a date. The choice depends only on the date, so every device (and the
 * morning notification) shows the same thing, and nothing returns before its whole
 * group has been shown.
 */
export const hash = (text) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
};

const shuffled = (list, seed) =>
  list.map((e) => [hash(`${seed}:${e.id}`), e]).sort((a, b) => a[0] - b[0]).map(([, e]) => e);

const dayNumber = (date) => Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000);

/** The order never changes, so everything waits equally long before it returns. */
function take(list, perDay, date, name) {
  const start = (dayNumber(date) % Math.floor(list.length / perDay)) * perDay;
  return shuffled(list, name).slice(start, start + perDay);
}

const COUNTRY_TOPICS = ['capitals', 'currencies', 'languages', 'leaders'];
const LOCAL_TOPICS = ['lkeconomy', 'cbsl', 'lkpeople'];
const general = ENTRIES.filter((e) => !e.day);
const countries = general.filter((e) => COUNTRY_TOPICS.includes(e.topic));
const isLocal = (e) => ['sl', 'politics'].includes(e.section) || LOCAL_TOPICS.includes(e.topic);
const local = general.filter(isLocal);
const other = general.filter((e) => !isLocal(e) && !COUNTRY_TOPICS.includes(e.topic));

/** Seven facts: two or more about Sri Lanka, one country and the rest from everything else. */
export const factsOf = (date) => [
  ...take(local, 2, date, 'local'),
  ...take(other, 4, date, 'other'),
  ...take(countries, 1, date, 'country'),
];
export const daysOn = (date) => ENTRIES.filter((e) => e.day === date.slice(5));
export const quizOf = (date) => take(QUESTIONS, 10, date, 'quiz');
