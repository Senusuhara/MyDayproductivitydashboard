import { useEffect, useState } from 'react';
import { App as AntApp, ConfigProvider } from 'antd';
import enGB from 'antd/locale/en_GB';
import { useAppData } from './context/AppDataContext';
import { buildTheme } from './theme';
import AppShell from './components/AppShell';
import { NewsProvider } from './context/NewsContext';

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
  }, [isDark]);

  return (
    <ConfigProvider theme={buildTheme(isDark, primaryColor)} locale={enGB}>
      <AntApp>
        <NewsProvider>
          <AppShell isDark={isDark} />
        </NewsProvider>
      </AntApp>
    </ConfigProvider>
  );
}
