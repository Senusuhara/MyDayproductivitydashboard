import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { loadNewsCache, saveNewsCache } from '../utils/storage';
import { useAppData } from './AppDataContext';

/**
 * News is served as a static JSON file (public/news.json) generated from free
 * RSS feeds by scripts/fetch-news.mjs – locally or on a GitHub Actions schedule.
 * The app fetches it on open, refreshes it periodically while open, and caches
 * the last good copy in localStorage so headlines are still visible offline.
 */
const NewsContext = createContext(null);
const NEWS_URL = `${import.meta.env.BASE_URL}news.json`;

export function NewsProvider({ children }) {
  const { data } = useAppData();
  const refreshMins = data.preferences.newsRefreshMins || 30;
  const [cache, setCache] = useState(loadNewsCache);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      const res = await fetch(`${NEWS_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`The news file could not be loaded (HTTP ${res.status}).`);
      const json = await res.json();
      if (!json || !json.categories) throw new Error('The news file is in an unexpected format.');
      const next = { fetchedAt: new Date().toISOString(), ...json };
      setCache(next);
      saveNewsCache(next);
      setError(null);
    } catch (err) {
      setError(
        err instanceof SyntaxError
          ? 'The news file is missing or invalid. Run “npm run fetch-news” locally, or check the GitHub Actions workflow.'
          : navigator.onLine === false || err instanceof TypeError // fetch rejects with TypeError when unreachable
            ? 'MyDay could not reach the news. Check your internet connection and try again.'
            : err.message,
      );
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, []);

  // Fetch on open, then periodically while the app is open.
  useEffect(() => {
    refresh();
    const id = setInterval(refresh, refreshMins * 60 * 1000);
    return () => clearInterval(id);
  }, [refresh, refreshMins]);

  // Refresh when the tab becomes visible again after a while.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      const age = cache?.fetchedAt ? Date.now() - new Date(cache.fetchedAt).getTime() : Infinity;
      if (age > refreshMins * 60 * 1000) refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [cache, refresh, refreshMins]);

  const value = useMemo(() => ({ news: cache, loading, error, refresh }), [cache, loading, error, refresh]);
  return <NewsContext.Provider value={value}>{children}</NewsContext.Provider>;
}

export const useNews = () => {
  const ctx = useContext(NewsContext);
  if (!ctx) throw new Error('useNews must be used inside NewsProvider');
  return ctx;
};
