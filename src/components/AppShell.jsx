import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { Alert, App, Button, Grid, Layout, Menu, Space, Spin, Tooltip, Typography } from 'antd';
import {
  BulbOutlined,
  CheckSquareOutlined,
  DashboardOutlined,
  LockOutlined,
  MenuOutlined,
  MoonOutlined,
  ReadOutlined,
  SettingOutlined,
  SunOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import { useAppData } from '../context/AppDataContext';
import { useAccount } from '../context/AccountContext';
import { useLock } from '../context/LockContext';
import { getSaveFailed, subscribe } from '../store/dataStore';
import useHashPage from '../hooks/useHashPage';
import useKnowledgeNotice from '../hooks/useKnowledgeNotice';
import useReviewReminder from '../hooks/useReviewReminder';
import useIsPhone from '../hooks/useIsPhone';
import LiveClock from './LiveClock';
import MorningQuote from './MorningQuote';
import MovedNotice from './MovedNotice';
import PhoneNav from './PhoneNav';
import SyncStatus from './SyncStatus';
import Dashboard from '../pages/Dashboard';
import Tasks from '../pages/Tasks';
import Settings from '../pages/Settings';
import { KNOWLEDGE_MENU, viewPath } from '../data/knowledge/menu';

const Money = lazy(() => import('../pages/Money'));
const News = lazy(() => import('../pages/News'));
const Knowledge = lazy(() => import('../pages/Knowledge'));

const { Sider, Header, Content, Footer } = Layout;

const PAGES = {
  dashboard: { label: 'Dashboard', icon: <DashboardOutlined />, component: Dashboard },
  tasks: { label: 'Tasks', icon: <CheckSquareOutlined />, component: Tasks },
  money: { label: 'Money', icon: <WalletOutlined />, component: Money },
  news: { label: 'News', icon: <ReadOutlined />, component: News },
  knowledge: { label: 'සාමාන්‍ය දැනුම', icon: <BulbOutlined />, component: Knowledge, submenu: KNOWLEDGE_MENU, pathOf: viewPath },
  settings: { label: 'Settings', icon: <SettingOutlined />, component: Settings },
};

const PAGE_KEYS = Object.keys(PAGES);

// Old bookmarks keep working.
const MOVED = {
  tracker: 'tasks/progress',
  analytics: 'tasks/progress',
  review: 'tasks/day-end',
  quotes: 'dashboard',
};

export default function AppShell({ isDark }) {
  const { data, setPreferences } = useAppData();
  const { hasPasscode, lock } = useLock();
  const { status: accountStatus } = useAccount();
  const saveFailed = useSyncExternalStore(subscribe, getSaveFailed);
  const screens = Grid.useBreakpoint();
  const isPhone = useIsPhone(); // bottom tabs
  const isMobile = !screens.lg; // slide-in menu
  const [page, view, navigate, detail] = useHashPage(PAGE_KEYS, 'dashboard', MOVED);
  const [collapsed, setCollapsed] = useState(isMobile);
  const { notification } = App.useApp();

  useReviewReminder(notification, page === 'tasks' && view === 'day-end', () => navigate('tasks/day-end'));

  useKnowledgeNotice(notification, page === 'knowledge', () => navigate('knowledge/daily'));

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
          selectedKeys={[PAGES[page].submenu ? PAGES[page].pathOf(view || 'home') : page]}
          onClick={({ key }) => go(key)}
          style={{ borderInlineEnd: 0, padding: '0 8px' }}
          items={Object.entries(PAGES).map(([key, p]) => ({
            key: p.submenu ? `${key}-menu` : key,
            icon: p.icon,
            label: p.label,
            children: p.submenu?.map((m) => ({ key: p.pathOf(m.key), label: `${m.icon} ${m.label}` })),
          }))}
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
          <MovedNotice />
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
                <Page view={view} detail={detail} navigate={go} />
              </div>
            ) : (
              <Page view={view} detail={detail} navigate={go} />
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
