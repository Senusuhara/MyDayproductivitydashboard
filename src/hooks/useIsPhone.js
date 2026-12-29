import { useSyncExternalStore } from 'react';

// Same limit as `@media (max-width: 767px)` in styles.css and Ant Design's `md`.
const query = window.matchMedia('(max-width: 767px)');
const subscribe = (fn) => {
  query.addEventListener('change', fn);
  return () => query.removeEventListener('change', fn);
};

/** True on phone-sized screens, which get their own navigation and task list. */
export default function useIsPhone() {
  return useSyncExternalStore(subscribe, () => query.matches);
}
