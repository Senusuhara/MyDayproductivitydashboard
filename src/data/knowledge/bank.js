import sriLanka from './sri-lanka.js';
import world from './world.js';
import science from './science.js';
import economy from './economy.js';
import politics from './politics.js';
import sports from './sports.js';
import people from './people.js';
import facts from './facts.js';
import { COUNTRIES, DAYS, EVENTS, LEADERS } from './tables.js';
import { TOPIC_SECTION } from './structure.js';

/**
 * Builds the whole bank once. Each entry is
 *   { id, topic, section, title, text, changes, day?, question: { q, answer, wrong: [3] } }
 * `changes` marks facts that can become out of date.
 */
const lines = (text) => text.trim().split('\n').map((row) => row.split('|').map((cell) => cell.trim()));

const entries = [];
const add = (entry) => entries.push({ changes: false, section: TOPIC_SECTION[entry.topic], ...entry });

[sriLanka, world, science, economy, politics, sports, people, facts].forEach((source) => {
  let topic = null;
  let n = 0;
  source.trim().split('\n').forEach((row) => {
    if (row.startsWith('@')) {
      topic = row.slice(1).trim();
      n = 0;
      return;
    }
    const [title, text, q, answer, a, b, c, flag] = row.split('|').map((cell) => cell.trim());
    n += 1;
    add({ id: `${topic}-${n}`, topic, title, text, changes: flag === '~', question: { q, answer, wrong: [a, b, c] } });
  });
});

/** Three different values for wrong answers, always the same ones for the same row. */
const pickOthers = (pool, answer, row) => {
  const others = [...new Set(pool)].filter((v) => v !== answer);
  const step = Math.max(1, Math.floor(others.length / 4));
  return [0, 1, 2].map((k) => others[(row * 5 + k * step + k) % others.length]);
};

const countries = lines(COUNTRIES);
const single = (language) => !language.endsWith('*');
countries.forEach(([country, capital, currency, language, continent], i) => {
  const plain = language.replace('*', '');
  // Wrong answers come from the same continent where possible, which makes better questions.
  const near = countries.filter((c) => c[4] === continent);
  const pool = near.length > 5 ? near : countries;
  add({
    id: `capitals-${i + 1}`,
    topic: 'capitals',
    title: `${country} රටේ අගනුවර: ${capital}`,
    text: `මහාද්වීපය: ${continent}. මුදල් ඒකකය: ${currency}.`,
    question: { q: `${country} රටේ අගනුවර කුමක්ද?`, answer: capital, wrong: pickOthers(pool.map((c) => c[1]), capital, i) },
  });
  add({
    id: `currencies-${i + 1}`,
    topic: 'currencies',
    title: `${country} රටේ මුදල් ඒකකය: ${currency}`,
    text: `අගනුවර: ${capital}.`,
    question: { q: `${country} රටේ මුදල් ඒකකය කුමක්ද?`, answer: currency, wrong: pickOthers(countries.map((c) => c[2]), currency, i) },
  });
  add({
    id: `languages-${i + 1}`,
    topic: 'languages',
    title: `${country} රටේ ප්‍රධාන භාෂාව: ${plain}`,
    text: `මහාද්වීපය: ${continent}.`,
    question: single(language) && {
      q: `${country} රටේ ප්‍රධාන භාෂාව කුමක්ද?`,
      answer: plain,
      wrong: pickOthers(countries.filter((c) => single(c[3])).map((c) => c[3]), plain, i),
    },
  });
});

const leaders = lines(LEADERS);
leaders.forEach(([country, office, name], i) => {
  add({
    id: `leaders-${i + 1}`,
    topic: 'leaders',
    title: `${country} රටේ ${office}: ${name}`,
    text: 'මෙම තනතුර මැතිවරණයකින් හෝ පත්වීමකින් වෙනස් විය හැකි ය.',
    changes: true,
    question: {
      q: `${country} රටේ වත්මන් ${office} කවුද?`,
      answer: name,
      wrong: pickOthers(leaders.filter((l) => l[0] !== country).map((l) => l[2]), name, i),
    },
  });
});

export const MONTHS = ['ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්'];
export const dayLabel = (mmdd) => `${MONTHS[Number(mmdd.slice(0, 2)) - 1]} ${Number(mmdd.slice(3))}`;

const DAY_TOPIC = { u: 'undays', n: 'nationaldays', a: 'anniversaries' };
const days = lines(DAYS);
days.forEach(([date, kind, name, purpose, background], i) => {
  const when = dayLabel(date);
  add({
    id: `day-${date}-${kind}`,
    topic: DAY_TOPIC[kind],
    title: `${when}: ${name}`,
    text: `${purpose}. ${background}`,
    day: date,
    question: {
      q: `${name} යෙදෙන්නේ කවදාද?`,
      answer: when,
      wrong: pickOthers(days.map((d) => dayLabel(d[0])), when, i),
    },
  });
});

export const ENTRIES = entries;
export const BY_ID = new Map(entries.map((e) => [e.id, e]));
export const QUESTIONS = entries.filter((e) => e.question);
export const UPCOMING = lines(EVENTS).map(([start, end, name, note]) => ({ start, end, name, note }));
