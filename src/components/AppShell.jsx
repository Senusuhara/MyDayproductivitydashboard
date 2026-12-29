import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { Alert, App, Button, Grid, Layout, Menu, Space, Spin, Tooltip, Typography } from 'antd';
import {
  BarChartOutlined,
  BookOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
  DashboardOutlined,
  LockOutlined,
  MenuOutlined,
  MoonOutlined,
  ReadOutlined,
  SettingOutlined,
  SunOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useAppData } from '../context/AppDataContext';
import { useAccount } from '../context/AccountContext';
import { useLock } from '../context/LockContext';
import { getSaveFailed, subscribe } from '../store/dataStore';
import useHashPage from '../hooks/useHashPage';
import useReviewReminder from '../hooks/useReviewReminder';
import useIsPhone from '../hooks/useIsPhone';
import LiveClock from './LiveClock';
import MorningQuote from './MorningQuote';
import PhoneNav from './PhoneNav';
import SyncStatus from './SyncStatus';
import Dashboard from '../pages/Dashboard';
import Tasks from '../pages/Tasks';
import Tracker from '../pages/Tracker';
import Review from '../pages/Review';
import Quotes from '../pages/Quotes';
import Settings from '../pages/Settings';

// Heavier pages (charts / network) are loaded on demand.
const News = lazy(() => import('../pages/News'));
const Analytics = lazy(() => import('../pages/Analytics'));

const { Sider, Header, Content, Footer } = Layout;

const PAGES = {
  dashboard: { label: 'Dashboard', icon: <DashboardOutlined />, component: Dashboard },
  tasks: { label: 'Tasks', icon: <CheckSquareOutlined />, component: Tasks },
  tracker: { label: 'Productivity', icon: <ThunderboltOutlined />, component: Tracker },
  review: { label: 'Daily Review', icon: <CalendarOutlined />, component: Review },
  news: { label: 'News', icon: <ReadOutlined />, component: News },
  analytics: { label: 'Analytics', icon: <BarChartOutlined />, component: Analytics },
  quotes: { label: 'Quotes', icon: <BookOutlined />, component: Quotes },
  settings: { label: 'Settings', icon: <SettingOutlined />, component: Settings },
};

const PAGE_KEYS = Object.keys(PAGES);

export default function AppShell({ isDark }) {
  const { data, setPreferences } = useAppData();
  const { hasPasscode, lock } = useLock();
  const { status: accountStatus } = useAccount();
  const saveFailed = useSyncExternalStore(subscribe, getSaveFailed);
  const screens = Grid.useBreakpoint();
  const isPhone = useIsPhone(); // bottom tabs
  const isMobile = !screens.lg; // slide-in menu
  const [page, navigate] = useHashPage(PAGE_KEYS, 'dashboard');
  const [collapsed, setCollapsed] = useState(isMobile);
  const { notification } = App.useApp();

  useReviewReminder(notification, () => navigate('review'));

  useEffect(() => setCollapsed(isMobile), [isMobile]);

  const Page = PAGES[page].component;

  const go = (key) => {
    navigate(key);
    if (isMobile) setCollapsed(true);
    window.scrollTo({ top: 0 });
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {!isPhone && <Sider
        width={232}
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        collapsedWidth={isMobile ? 0 : 72}
        trigger={null}
        style={{
          position: isMobile ? 'fixed' : 'sticky',
          top: 0,
          height: '100vh',
          zIndex: 100,
          borderRight: `1px solid ${isDark ? '#1d2b21' : '#e3eee5'}`,
          boxShadow: isMobile && !collapsed ? '0 0 40px rgba(0,0,0,.25)' : undefined,
        }}
      >
        <div className="myday-brand">
          <img src="./favicon.svg" alt="" className="myday-brand-logo" />
          {!collapsed && <span>MyDay</span>}
        </div>
        <Menu
          mode="inline"
          selectedKeys={[page]}
          onClick={({ key }) => go(key)}
          style={{ borderInlineEnd: 0, padding: '0 8px' }}
          items={Object.entries(PAGES).map(([key, p]) => ({ key, icon: p.icon, label: p.label }))}
        />
      </Sider>}
      {!isPhone && isMobile && !collapsed && (
        <div
          onClick={() => setCollapsed(true)}
          style={{ position: 'fixed', inset: 0, zIndex: 99, background: 'rgba(0,0,0,.35)' }}
        />
      )}
      <Layout>
        <Header
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: `1px solid ${isDark ? '#1d2b21' : '#e3eee5'}`,
          }}
        >
          <Space>
            {isPhone ? (
              <img src="./favicon.svg" alt="" className="myday-brand-logo" style={{ display: 'block' }} />
            ) : (
              <Button
                type="text"
                aria-label="Toggle menu"
                icon={<MenuOutlined />}
                onClick={() => setCollapsed((c) => !c)}
              />
            )}
            <Typography.Title level={4} style={{ margin: 0 }}>
              {isPhone && page === 'dashboard' ? 'MyDay' : PAGES[page].label}
            </Typography.Title>
          </Space>
          <Space size="middle">
            {screens.sm && <LiveClock />}
            <SyncStatus />
            {hasPasscode && (
              <Tooltip title="Lock MyDay">
                <Button shape="circle" aria-label="Lock" icon={<LockOutlined />} onClick={lock} />
              </Tooltip>
            )}
            <Tooltip title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}>
              <Button
                shape="circle"
                aria-label="Toggle theme"
                icon={isDark ? <SunOutlined /> : <MoonOutlined />}
                onClick={() => setPreferences({ theme: isDark ? 'light' : 'dark' })}
              />
            </Tooltip>
          </Space>
        </Header>
        <Content style={{ padding: 24, maxWidth: 1400, width: '100%', margin: '0 auto' }}>
          {saveFailed && (
            <Alert
              type="error"
              showIcon
              style={{ marginBottom: 16 }}
              message="Your last change could not be saved"
              description="This browser’s storage is full or blocked. Export a JSON backup in Settings before closing MyDay."
            />
          )}
          <Suspense fallback={<Spin size="large" style={{ display: 'block', margin: '80px auto' }} />}>
            {isPhone ? (
              <div key={page} className="myday-page">
                <Page navigate={go} />
              </div>
            ) : (
              <Page navigate={go} />
            )}
          </Suspense>
        </Content>
        {!isPhone && <Footer style={{ textAlign: 'center', fontSize: 12, opacity: 0.7 }}>
          MyDay · {accountStatus === 'ready' ? 'Synced to your account' : 'Data stays in this browser'} · {data.tasks.length} tasks ·{' '}
          {Object.keys(data.reports).length} daily reports
        </Footer>}
      </Layout>
      {isPhone && <MorningQuote />}
      {isPhone && <PhoneNav pages={PAGES} page={page} onNavigate={go} />}
    </Layout>
  );
}
