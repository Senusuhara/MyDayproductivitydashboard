import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { App } from 'antd';
import { MONEY_PERSON_KEY } from '../constants';
import { mergeCategories, readEntries } from '../utils/finance';

const MoneyContext = createContext(null);
const PERSON_IDS = ['a', 'b'];

/**
 * The money of the two people who share this account. Mounted by the Money page only,
 * so the rest of the app does not read it.
 * status: 'loading' | 'new' (names not entered yet) | 'ready' | 'error'
 * `me` is who uses this device ('a' | 'b' | null). It is remembered per device.
 */
export function MoneyProvider({ children }) {
  const { message } = App.useApp();
  const [cloud, setCloud] = useState(null);
  const [settings, setSettings] = useState(undefined); // undefined = not known yet
  const [months, setMonths] = useState(null);
  const [error, setError] = useState(null);
  const [me, setMe] = useState(() => {
    const saved = localStorage.getItem(MONEY_PERSON_KEY);
    return PERSON_IDS.includes(saved) ? saved : null;
  });

  useEffect(() => {
    let stop = null;
    let cancelled = false;
    import('../cloud/money')
      .then((c) => {
        if (cancelled) return;
        setCloud(c);
        stop = c.openMoney({
          onSettings: (data, fromCache) => {
            // An empty offline copy doesn't mean nothing was set up.
            if (data || !fromCache) {
              setSettings(data);
              setError(null);
            } else if (!navigator.onLine) setError('Connect to the internet to open your money for the first time.');
          },
          onMonths: setMonths,
          onError: (err) => setError(c.explain(err)),
        });
      })
      .catch(() => !cancelled && setError('This page could not be loaded. Check your internet and try again.'));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  const entries = useMemo(() => readEntries(months || {}), [months]);
  const categories = useMemo(() => mergeCategories(settings?.categories), [settings]);

  /** Changes show at once and upload when there is a connection; only a refusal is an error. */
  const inBackground = useCallback(
    (promise) => {
      promise.catch((err) => message.error(`Not saved. ${cloud.explain(err)}`));
    },
    [cloud, message],
  );

  const chooseMe = useCallback((id) => {
    localStorage.setItem(MONEY_PERSON_KEY, id);
    setMe(id);
  }, []);

  const value = useMemo(() => {
    const people = settings?.people;
    let status = 'loading';
    if (error) status = 'error';
    else if (settings !== undefined && !people) status = 'new';
    else if (people && months) status = 'ready';

    return {
      status,
      error,
      me,
      chooseMe,
      entries,
      categories,
      house: settings?.house,
      people: people ? PERSON_IDS.map((id) => ({ id, ...people[id] })) : [],
      personOf: (id) => people?.[id] || { name: 'Someone', icon: '👤' },
      saveSettings: (changes) => inBackground(cloud.saveSettings(changes)),
      saveEntry: (entry, previous) => {
        const stamp = new Date().toISOString();
        const { id, type, amount, date, category, note, need, person, earlier } = entry;
        // Every field is always written, so nothing is left over from an earlier version.
        const complete = {
          id,
          type,
          amount: Math.round(amount * 100) / 100,
          date,
          category,
          note: note?.trim() || '',
          need: type === 'expense' ? need : null,
          earlier: type === 'saving' && Boolean(earlier),
          person,
          createdAt: previous?.createdAt || entry.createdAt || stamp,
          updatedAt: stamp,
        };
        inBackground(cloud.writeEntry(complete, previous));
      },
      deleteEntry: (entry) => inBackground(cloud.removeEntry(entry)),
    };
  }, [cloud, settings, months, entries, categories, error, me, chooseMe, inBackground]);

  return <MoneyContext.Provider value={value}>{children}</MoneyContext.Provider>;
}

export const useMoney = () => {
  const ctx = useContext(MoneyContext);
  if (!ctx) throw new Error('useMoney must be used inside MoneyProvider');
  return ctx;
};
