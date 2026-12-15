import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { UNLOCKED_SESSION_KEY } from '../constants';
import { createLockConfig, loadLockConfig, saveLockConfig, verifyPasscode } from '../utils/passcode';

const LockContext = createContext(null);

const ATTEMPTS_KEY = 'myday:lockAttempts';
const MAX_ATTEMPTS = 5;
const COOLDOWN_MS = 30 * 1000;
const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'];

const readAttempts = () => {
  try {
    return JSON.parse(localStorage.getItem(ATTEMPTS_KEY)) || { count: 0, until: 0 };
  } catch {
    return { count: 0, until: 0 };
  }
};

/**
 * Holds the passcode-lock state. "Unlocked" lasts for the browser tab's session,
 * so a page reload keeps you in, while a new tab or browser restart asks again.
 */
export function LockProvider({ children }) {
  const [config, setConfig] = useState(loadLockConfig);
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem(UNLOCKED_SESSION_KEY) === '1');
  const [attempts, setAttempts] = useState(readAttempts);
  const lastActivity = useRef(Date.now());

  const isLocked = Boolean(config) && !unlocked;

  const persistAttempts = (next) => {
    setAttempts(next);
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(next));
  };

  const markUnlocked = () => {
    sessionStorage.setItem(UNLOCKED_SESSION_KEY, '1');
    lastActivity.current = Date.now();
    setUnlocked(true);
  };

  const lock = useCallback(() => {
    sessionStorage.removeItem(UNLOCKED_SESSION_KEY);
    setUnlocked(false);
  }, []);

  /** Returns { ok, error }. Applies a cooldown after repeated wrong passcodes. */
  const unlock = useCallback(
    async (passcode) => {
      const current = readAttempts();
      if (current.until > Date.now()) {
        return { ok: false, error: 'Too many attempts. Please wait.' };
      }
      if (await verifyPasscode(passcode, config)) {
        persistAttempts({ count: 0, until: 0 });
        markUnlocked();
        return { ok: true };
      }
      const count = current.count + 1;
      if (count >= MAX_ATTEMPTS) {
        persistAttempts({ count: 0, until: Date.now() + COOLDOWN_MS });
        return { ok: false, error: `Too many wrong attempts. Try again in ${COOLDOWN_MS / 1000} seconds.` };
      }
      persistAttempts({ count, until: 0 });
      return { ok: false, error: `Wrong passcode. ${MAX_ATTEMPTS - count} attempt(s) left before a short wait.` };
    },
    [config],
  );

  const setPasscode = useCallback(
    async (passcode) => {
      const cfg = await createLockConfig(passcode, config?.autoLockMins ?? 0);
      saveLockConfig(cfg);
      setConfig(cfg);
      markUnlocked();
    },
    [config],
  );

  const removePasscode = useCallback(() => {
    saveLockConfig(null);
    setConfig(null);
    persistAttempts({ count: 0, until: 0 });
  }, []);

  const setAutoLock = useCallback(
    (mins) => {
      if (!config) return;
      const cfg = { ...config, autoLockMins: mins };
      saveLockConfig(cfg);
      setConfig(cfg);
    },
    [config],
  );

  // Auto-lock after a period of inactivity.
  const autoLockMins = config?.autoLockMins || 0;
  useEffect(() => {
    if (!config || !unlocked || !autoLockMins) return undefined;
    lastActivity.current = Date.now();
    const onActivity = () => {
      lastActivity.current = Date.now();
    };
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    const id = setInterval(() => {
      if (Date.now() - lastActivity.current > autoLockMins * 60 * 1000) lock();
    }, 15 * 1000);
    return () => {
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, onActivity));
      clearInterval(id);
    };
  }, [config, unlocked, autoLockMins, lock]);

  const value = useMemo(
    () => ({
      hasPasscode: Boolean(config),
      isLocked,
      autoLockMins,
      cooldownUntil: attempts.until,
      lock,
      unlock,
      setPasscode,
      removePasscode,
      setAutoLock,
      verify: (passcode) => verifyPasscode(passcode, config),
    }),
    [config, isLocked, autoLockMins, attempts.until, lock, unlock, setPasscode, removePasscode, setAutoLock],
  );

  return <LockContext.Provider value={value}>{children}</LockContext.Provider>;
}

export const useLock = () => {
  const ctx = useContext(LockContext);
  if (!ctx) throw new Error('useLock must be used inside LockProvider');
  return ctx;
};
