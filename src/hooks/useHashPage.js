import { useCallback, useEffect, useState } from 'react';

/**
 * Minimal hash-based navigation (#/tasks). Hash URLs work on GitHub Pages
 * without any server-side rewrite rules, and no router dependency is needed.
 */
export default function useHashPage(validPages, fallback) {
  const read = useCallback(() => {
    const key = window.location.hash.replace(/^#\/?/, '');
    return validPages.includes(key) ? key : fallback;
  }, [validPages, fallback]);

  const [page, setPage] = useState(read);

  useEffect(() => {
    const onHash = () => setPage(read());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [read]);

  const navigate = useCallback((key) => {
    window.location.hash = `/${key}`;
  }, []);

  return [page, navigate];
}
