import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ACCOUNT_CHOICE_KEY } from '../constants';
import { isCloudConfigured } from '../cloud/config';
import * as store from '../store/dataStore';
import { disableMorningPush } from '../utils/morningPush';
import { deviceDataFor, markDeviceDataMoved } from '../utils/storage';

const AccountContext = createContext(null);

const UPLOAD_WAIT_MS = 15 * 1000;

let clientPromise = null;
/** The Firebase SDK is large, so it is only downloaded when an account is used. */
const loadClient = () => {
  clientPromise ??= import('../cloud/client').catch((err) => {
    clientPromise = null;
    throw err;
  });
  return clientPromise;
};

const initialStatus = () => {
  if (!isCloudConfigured) return 'off';
  return localStorage.getItem(ACCOUNT_CHOICE_KEY) === 'local' ? 'local' : 'starting';
};

/**
 * status: 'off'       – no Firebase project set up; local storage only
 *         'local'     – the user chose to continue without an account
 *         'starting'  – checking whether somebody is signed in
 *         'signedOut' | 'loading' (signed in, fetching data) | 'ready'
 */
export function AccountProvider({ children }) {
  const [status, setStatus] = useState(initialStatus);
  const [email, setEmail] = useState(null);
  const [sync, setSync] = useState({ pending: false, fromCache: true });
  const [error, setError] = useState(null);
  const [deviceData, setDeviceData] = useState(null); // data on this device not yet in the account
  const userId = useRef(null);
  const sessionRef = useRef(null);

  const wantsAccount = status !== 'off' && status !== 'local';

  useEffect(() => {
    if (!wantsAccount) return undefined;
    let cancelled = false;
    let stopWatching = null;
    let session = null;
    const closeSession = () => {
      session?.close();
      session = null;
      sessionRef.current = null;
    };

    loadClient()
      .then((client) => {
        if (cancelled) return;
        stopWatching = client.watchUser((user) => {
          closeSession();
          userId.current = user?.uid ?? null;
          setEmail(user?.email ?? null);
          setDeviceData(null);
          setError(null);
          if (!user) {
            store.leaveCloud();
            setStatus('signedOut');
            return;
          }

          setStatus('loading');
          let isReady = false;
          let isCurrent = false;
          session = client.openSession(user.uid, {
            onMonths: store.receiveMonths,
            onSettings: store.receiveSettings,
            onError: (err) => setError(client.explain(err)),
            onStatus: ({ pending, fromCache, hasSettings }) => {
              setSync({ pending, fromCache });
              if (!isReady && (hasSettings || !fromCache)) {
                isReady = true;
                setStatus('ready');
              }
              if (!isCurrent && !fromCache) {
                isCurrent = true;
                store.cloudIsCurrent({ hasSettings });
                setDeviceData(deviceDataFor(user.uid));
              }
            },
          });
          sessionRef.current = session;
          store.enterCloud(session);
        });
      })
      .catch(() => {
        if (cancelled) return;
        setError('Sign-in could not be loaded. Check your internet and reload the page.');
        setStatus('signedOut');
      });

    return () => {
      cancelled = true;
      stopWatching?.();
      closeSession();
    };
  }, [wantsAccount]);

  /** Runs a client call and turns Firebase error codes into readable messages. */
  const run = useCallback(async (fn) => {
    const client = await loadClient();
    try {
      await fn(client);
    } catch (err) {
      throw new Error(client.explain(err));
    }
  }, []);

  const continueWithoutAccount = useCallback(() => {
    localStorage.setItem(ACCOUNT_CHOICE_KEY, 'local');
    store.switchToLocal();
    setError(null);
    setStatus('local');
  }, []);

  const switchToAccount = useCallback(() => {
    localStorage.removeItem(ACCOUNT_CHOICE_KEY);
    store.leaveCloud();
    setStatus('starting');
  }, []);

  /** Resolves false, without signing out, if changes are not uploaded yet (unless forced). */
  const signOut = useCallback(async ({ force = false } = {}) => {
    const client = await loadClient();
    store.flush();
    if (!force && !(await client.everythingSent())) return false;
    await disableMorningPush().catch(() => {}); // the next person here should not get it
    await client.signOutAndForget();
    return true;
  }, []);

  /**
   * Copies this device's data into the account. Resolves true once the server has it.
   * If the connection drops, the upload stays queued and the data is offered again at
   * the next start; adding it twice is harmless.
   */
  const addDeviceData = useCallback(async () => {
    const id = userId.current;
    const uploads = Promise.all([
      store.dispatch({ type: 'ADD_DEVICE_DATA', data: deviceData }),
      store.flush(), // favourites are part of the settings document
    ]).then(() => true);
    const timeout = new Promise((resolve) => {
      setTimeout(() => resolve(false), UPLOAD_WAIT_MS);
    });
    const uploaded = await Promise.race([uploads, timeout]);
    if (uploaded) markDeviceDataMoved(id);
    setDeviceData(null);
    return uploaded;
  }, [deviceData]);

  const saveDevice = useCallback(async (id, device) => {
    if (!sessionRef.current) throw new Error('Sign in first.');
    const timeout = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('No connection. Please try again.')), UPLOAD_WAIT_MS);
    });
    await Promise.race([sessionRef.current.saveDevice(id, device), timeout]);
  }, []);

  const skipDeviceData = useCallback(() => setDeviceData(null), []);

  const value = useMemo(
    () => ({
      status,
      email,
      sync,
      error,
      deviceData,
      signIn: (mail, password) => run((c) => c.signIn(mail, password)),
      signUp: (mail, password) => run((c) => c.signUp(mail, password)),
      resetPassword: (mail) => run((c) => c.resetPassword(mail)),
      signOut,
      continueWithoutAccount,
      switchToAccount,
      addDeviceData,
      skipDeviceData,
      saveDevice,
    }),
    [status, email, sync, error, deviceData, run, signOut, continueWithoutAccount, switchToAccount, addDeviceData, skipDeviceData, saveDevice],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export const useAccount = () => {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccount must be used inside AccountProvider');
  return ctx;
};
