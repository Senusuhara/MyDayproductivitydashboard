import { useCallback, useEffect, useState } from 'react';

/**
 * Minimal hash-based navigation (#/tasks or #/tasks/progress). Hash URLs work on
 * GitHub Pages without any server-side rewrite rules, and no router dependency is
 * needed. `moved` maps addresses of removed pages to their new place.
 * Returns [page, view, navigate, detail]; detail is the optional third part.
 */
export default function useHashPage(validPages, fallback, moved = {}) {
  const read = useCallback(() => {
    const path = window.location.hash.replace(/^#\/?/, '');
    const target = moved[path] || path;
    return validPages.includes(target.split('/')[0]) ? target : fallback;
  }, [validPages, fallback, moved]);

  const [path, setPath] = useState(read);

  useEffect(() => {
    const onHash = () => setPath(read());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [read]);

  const navigate = useCallback((target) => {
    window.location.hash = `/${target}`;
  }, []);

  const [page, view, detail] = path.split('/');
  return [page, view, navigate, detail];
}
