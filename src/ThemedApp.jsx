import { useEffect, useState } from 'react';
import { App as AntApp, ConfigProvider } from 'antd';
import enGB from 'antd/locale/en_GB';
import { useAppData } from './context/AppDataContext';
import { buildTheme } from './theme';
import AppShell from './components/AppShell';
import { NewsProvider } from './context/NewsContext';
import { LockProvider, useLock } from './context/LockContext';
import LockScreen from './components/LockScreen';
import AccountGate from './components/AccountGate';
import { AccountProvider } from './context/AccountContext';
import UpdatePrompt from './components/UpdatePrompt';

/** Shows the lock screen instead of the app while a passcode is set and not entered. */
function LockGate({ children }) {
  const { isLocked } = useLock();
  return isLocked ? <LockScreen /> : children;
}

const prefersDark = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches;

export default function ThemedApp() {
  const { data } = useAppData();
  const { theme: themePref, primaryColor } = data.preferences;
  const [systemDark, setSystemDark] = useState(prefersDark);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isDark = themePref === 'dark' || (themePref === 'system' && systemDark);

  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
    // Colours the phone's status bar to match the app header.
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#101a13' : '#ffffff');
  }, [isDark]);

  return (
    <ConfigProvider theme={buildTheme(isDark, primaryColor)} locale={enGB}>
      <AntApp>
        <UpdatePrompt />
        <AccountProvider>
          <LockProvider>
            <LockGate>
              <AccountGate>
                <NewsProvider>
                  <AppShell isDark={isDark} />
                </NewsProvider>
              </AccountGate>
            </LockGate>
          </LockProvider>
        </AccountProvider>
      </AntApp>
    </ConfigProvider>
  );
}
