import { BY_ID, QUESTIONS } from '../data/knowledge/bank.js';
import { TOPIC_SECTION } from '../data/knowledge/structure.js';

/** Progress is a plain object; the cloud and local versions have the same shape. */
export const EMPTY_PROGRESS = { answered: {}, marked: {}, favourites: {}, days: {}, quizzes: {} };

export const isNewsId = (id) => id.startsWith('news-');
/** News ids carry their month (news-2026-12-ab12cd), so a saved one can be found again. */
export const newsMonth = (id) => id.slice(5, 12);
export const sectionOf = (id) => (isNewsId(id) ? 'news' : BY_ID.get(id)?.section);

const shuffle = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};
export const sample = (list, count) => shuffle(list).slice(0, count);

/** Turns a bank entry or a news item into a question with shuffled options. */
export const toQuestion = (entry) => {
  const { q, answer, wrong } = entry.question;
  const options = shuffle([answer, ...wrong]);
  return {
    id: entry.id,
    q,
    options,
    answer: options.indexOf(answer),
    title: entry.title,
    why: entry.question.why || entry.text || entry.summary || '',
    link: entry.link || null,
    changes: Boolean(entry.changes),
  };
};

export function createQuiz({ kind, label, entries, exam = false, minutes = null }) {
  const now = Date.now();
  return {
    id: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    kind,
    label,
    exam,
    items: entries.map(toQuestion),
    answers: {},
    index: 0,
    startedAt: now,
    endsAt: minutes ? now + minutes * 60000 : null,
    doneAt: null,
  };
}

export const scoreOf = (quiz) => quiz.items.filter((item, i) => quiz.answers[i] === item.answer).length;

export const questionsIn = (section, topic) =>
  QUESTIONS.filter((e) => (!section || e.section === section) && (!topic || e.topic === topic));

/** Local equivalent of what cloud/knowledge.js does with increments. */
export function addAnswers(progress, results, date) {
  const answered = { ...progress.answered };
  results.forEach(({ id, ok }) => {
    const old = answered[id] || { r: 0, w: 0 };
    answered[id] = { r: old.r + (ok ? 1 : 0), w: old.w + (ok ? 0 : 1), ok, at: date };
  });
  const day = progress.days[date] || {};
  const right = results.filter((r) => r.ok).length;
  return {
    ...progress,
    answered,
    days: { ...progress.days, [date]: { ...day, n: (day.n || 0) + results.length, c: (day.c || 0) + right } },
  };
}

const percent = (right, total) => (total ? Math.round((right / total) * 100) : 0);
const previousDay = (date) => new Date(Date.parse(`${date}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);

/** Days in a row with some learning, up to today. Today doesn't break it while it is still running. */
export function streakOf(days, today) {
  let date = days[today] ? today : previousDay(today);
  let streak = 0;
  while (days[date]) {
    streak += 1;
    date = previousDay(date);
  }
  return streak;
}

const WEAK_BELOW = 70;
const WEAK_MIN_ANSWERS = 3;

export function summarise(progress, today) {
  const sections = {};
  const topics = {};
  let right = 0;
  let wrong = 0;
  Object.entries(progress.answered).forEach(([id, a]) => {
    right += a.r;
    wrong += a.w;
    const topic = isNewsId(id) ? 'news' : BY_ID.get(id)?.topic;
    if (!topic) return; // a question that no longer exists still counts in the totals
    const section = topic === 'news' ? 'news' : TOPIC_SECTION[topic];
    [[sections, section], [topics, topic]].forEach(([group, key]) => {
      group[key] ||= { key, right: 0, total: 0 };
      group[key].right += a.r;
      group[key].total += a.r + a.w;
    });
  });
  const rank = (group) =>
    Object.values(group)
      .map((g) => ({ ...g, accuracy: percent(g.right, g.total) }))
      .sort((a, b) => b.accuracy - a.accuracy || b.total - a.total);
  const byTopic = rank(topics);
  return {
    attempted: right + wrong,
    right,
    wrong,
    accuracy: percent(right, right + wrong),
    streak: streakOf(progress.days, today),
    quizzes: Object.values(progress.quizzes).sort((a, b) => b.at.localeCompare(a.at)),
    sections: rank(sections),
    weak: byTopic.filter((t) => t.key !== 'news' && t.total >= WEAK_MIN_ANSWERS && t.accuracy < WEAK_BELOW).reverse().slice(0, 5),
    wrongIds: Object.keys(progress.answered).filter((id) => !progress.answered[id].ok),
    answeredIds: Object.entries(progress.answered).sort((a, b) => b[1].at.localeCompare(a[1].at)).map(([id]) => id),
  };
}

/** Search text without the invisible joiners that keyboards put in Sinhala words differently. */
export const normalise = (text) => text.toLowerCase().replace(/[\u200b-\u200d\ufeff]/g, '').replace(/\s+/g, ' ').trim();
export const matches = (query, ...fields) => {
  const text = normalise(fields.filter(Boolean).join(' '));
  return normalise(query).split(' ').every((word) => text.includes(word));
};

const MONTHS = ['ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්'];
export const monthName = (key) => `${key.slice(0, 4)} ${MONTHS[Number(key.slice(5, 7)) - 1]}`;
/** 2026-12-31 → 2026 දෙසැම්බර් 31 */
export const longDate = (key) => `${monthName(key)} ${Number(key.slice(8, 10))}`;
/** An ISO time in Sri Lanka: 2026 දෙසැම්බර් 31, 09:15 */
export const longTime = (iso) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]),
  );
  return `${longDate(`${p.year}-${p.month}-${p.day}`)}, ${p.hour}:${p.minute}`;
};
