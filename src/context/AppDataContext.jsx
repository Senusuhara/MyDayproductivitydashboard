import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import * as store from '../store/dataStore';
import { todayKey } from '../utils/date';

const AppDataContext = createContext(null);

const { dispatch } = store;
const actions = {
  addTask: (task) => dispatch({ type: 'ADD_TASK', task }),
  updateTask: (id, changes) => dispatch({ type: 'UPDATE_TASK', id, changes }),
  toggleTask: (id) => dispatch({ type: 'TOGGLE_TASK', id }),
  deleteTask: (id) => dispatch({ type: 'DELETE_TASK', id }),
  moveTasks: (ids, date) => dispatch({ type: 'MOVE_TASKS', ids, date }),
  saveReport: (date, report) => dispatch({ type: 'SAVE_REPORT', date, report }),
  toggleFavouriteQuote: (id) => dispatch({ type: 'TOGGLE_FAV_QUOTE', id }),
  setPreferences: (preferences) => dispatch({ type: 'SET_PREFERENCES', preferences }),
  replaceAll: (data) => dispatch({ type: 'REPLACE_ALL', data }),
  mergeAll: (data) => dispatch({ type: 'MERGE', data }),
};

export function AppDataProvider({ children }) {
  const data = useSyncExternalStore(store.subscribe, store.getData);
  const canSnapshot = useSyncExternalStore(store.subscribe, store.getCanSnapshot);
  const [today, setToday] = useState(todayKey);

  // Watch for the date changing (midnight in Asia/Colombo) while the app is open.
  useEffect(() => {
    const timer = setInterval(() => {
      const k = todayKey();
      setToday((prev) => (prev === k ? prev : k));
    }, 30 * 1000);
    return () => clearInterval(timer);
  }, []);

  // On open and on each new day, keep a permanent snapshot of previous days.
  useEffect(() => {
    if (canSnapshot) store.snapshotPastDays(today);
  }, [today, canSnapshot]);

  const value = useMemo(() => ({ data, today, ...actions }), [data, today]);
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export const useAppData = () => {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
};

/** Convenience hook returning tasks for a specific date. */
export const useTasksFor = (date) => {
  const { data } = useAppData();
  return useMemo(() => data.tasks.filter((t) => t.date === date), [data.tasks, date]);
};

export const useNowTick = (ms = 1000) => {
  const [, setTick] = useState(0);
  const tick = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    const id = setInterval(tick, ms);
    return () => clearInterval(id);
  }, [ms, tick]);
};
