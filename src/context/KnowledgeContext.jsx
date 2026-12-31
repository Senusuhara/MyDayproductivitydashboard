import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { App } from 'antd';
import { KNOWLEDGE_NEWS_KEY, KNOWLEDGE_PROGRESS_KEY, KNOWLEDGE_QUIZ_KEY } from '../constants';
import { useAccount } from './AccountContext';
import { useAppData } from './AppDataContext';
import { addAnswers, createQuiz, EMPTY_PROGRESS, newsMonth, scoreOf, summarise } from '../utils/knowledge';

const KnowledgeContext = createContext(null);
const BASE = `${import.meta.env.BASE_URL}knowledge/`;

const OFFLINE_ITEMS = 60;

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false; // storage is full; the app still works until it is closed
  }
};

const getJson = async (file) => {
  const res = await fetch(`${BASE}${file}?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

/** Current affairs collected by scripts/fetch-knowledge.mjs, one file per month. */
function useCurrentAffairs() {
  const [state, setState] = useState(() => ({ index: null, months: {}, ...read(KNOWLEDGE_NEWS_KEY, {}), loading: true, error: null }));

  const loadMonth = useCallback(async (month) => {
    const { items } = await getJson(`${month}.json`);
    setState((s) => ({ ...s, months: { ...s.months, [month]: items } }));
    return items;
  }, []);

  const refresh = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const index = await getJson('index.json');
      // On the first days of a month, "this week" also needs the month before.
      const newest = index.months.slice(0, index.updatedAt.slice(8, 10) <= '08' ? 2 : 1);
      const lists = await Promise.all(newest.map((m) => getJson(`${m}.json`)));
      const months = Object.fromEntries(newest.map((m, i) => [m, lists[i].items]));
      // Only the latest go into the small browser storage, which other parts of MyDay need too.
      const latest = lists.flatMap((l) => l.items).sort((a, b) => b.date.localeCompare(a.date)).slice(0, OFFLINE_ITEMS);
      const offline = Object.fromEntries(newest.map((m) => [m, latest.filter((i) => newsMonth(i.id) === m)]));
      write(KNOWLEDGE_NEWS_KEY, { index, months: offline });
      setState((s) => ({ index, months: { ...s.months, ...months }, loading: false, error: null }));
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: err.message }));
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { ...state, refresh, loadMonth };
}

/** Learning progress: in the account when signed in, otherwise on this device. */
export function KnowledgeProvider({ children }) {
  const { message } = App.useApp();
  const { status } = useAccount();
  const { today } = useAppData();
  const isCloud = status === 'ready';
  const [cloud, setCloud] = useState(null);
  const [progress, setProgress] = useState(() => (isCloud ? null : { ...EMPTY_PROGRESS, ...read(KNOWLEDGE_PROGRESS_KEY, {}) }));
  const [error, setError] = useState(null);
  const [quiz, setQuizState] = useState(() => read(KNOWLEDGE_QUIZ_KEY, null));
  const news = useCurrentAffairs();

  useEffect(() => {
    if (!isCloud) return undefined;
    let stop = null;
    let cancelled = false;
    import('../cloud/knowledge')
      .then((c) => {
        if (cancelled) return;
        setCloud(c);
        stop = c.openProgress({ onProgress: setProgress, onError: (err) => setError(c.explain(err)) });
      })
      .catch(() => !cancelled && setError('මෙම පිටුව පූරණය කළ නොහැකි විය. අන්තර්ජාල සම්බන්ධතාව පරීක්ෂා කරන්න.'));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [isCloud]);

  /** In the account, Firestore shows the change at once and uploads it when there is a connection. */
  const change = useCallback(
    (locally, inCloud) => {
      if (isCloud) {
        inCloud(cloud).catch((err) => message.error(`සුරැකීමට නොහැකි විය. ${cloud.explain(err)}`));
        return;
      }
      setProgress((p) => {
        const next = locally(p);
        write(KNOWLEDGE_PROGRESS_KEY, next);
        return next;
      });
    },
    [isCloud, cloud, message],
  );

  const setQuiz = useCallback((next) => {
    setQuizState(next);
    if (next) write(KNOWLEDGE_QUIZ_KEY, next); // so a reload doesn't lose an exam
    else localStorage.removeItem(KNOWLEDGE_QUIZ_KEY);
  }, []);

  const recorded = useRef(new Set()); // a quiz must be counted once, also when time runs out during submit

  const actions = useMemo(() => {
    const record = (results) => {
      if (results.length) change((p) => addAnswers(p, results, today), (c) => c.saveAnswers(results, today));
    };
    return {
      start: (options) => setQuiz(createQuiz(options)),
      closeQuiz: () => setQuiz(null),
      goTo: (current, index) => setQuiz({ ...current, index }),
      choose: (current, option) => {
        const { index, items, exam } = current;
        if (!exam && current.answers[index] !== undefined) return;
        setQuiz({ ...current, answers: { ...current.answers, [index]: option } });
        if (!exam) record([{ id: items[index].id, ok: option === items[index].answer }]);
      },
      finish: (current) => {
        if (current.doneAt || recorded.current.has(current.id)) return;
        recorded.current.add(current.id);
        const doneAt = Date.now();
        const done = { ...current, doneAt };
        setQuiz(done);
        if (current.exam) {
          record(
            current.items.flatMap((item, i) =>
              current.answers[i] === undefined ? [] : [{ id: item.id, ok: current.answers[i] === item.answer }],
            ),
          );
        }
        const result = {
          at: new Date(doneAt).toISOString(),
          date: today,
          kind: current.kind,
          label: current.label,
          total: current.items.length,
          right: scoreOf(current),
          secs: Math.round((doneAt - current.startedAt) / 1000),
        };
        change(
          (p) => ({ ...p, quizzes: { ...p.quizzes, [current.id]: result } }),
          (c) => c.saveQuiz(current.id, result, today),
        );
      },
      markRead: () =>
        change(
          (p) => ({ ...p, days: { ...p.days, [today]: { ...p.days[today], read: true } } }),
          (c) => c.saveRead(today),
        ),
      setFlag: (kind, id, on) => {
        const value = on ? new Date().toISOString() : null;
        change(
          (p) => {
            const { [id]: _, ...rest } = p[kind];
            return { ...p, [kind]: on ? { ...rest, [id]: value } : rest };
          },
          (c) => c.saveFlag(kind, id, value),
        );
      },
    };
  }, [change, setQuiz, today]);

  const stats = useMemo(() => progress && summarise(progress, today), [progress, today]);

  const value = useMemo(
    () => ({ progress, stats, error, quiz, news, today, ...actions }),
    [progress, stats, error, quiz, news, today, actions],
  );
  return <KnowledgeContext.Provider value={value}>{children}</KnowledgeContext.Provider>;
}

export const useKnowledge = () => {
  const ctx = useContext(KnowledgeContext);
  if (!ctx) throw new Error('useKnowledge must be used inside KnowledgeProvider');
  return ctx;
};
