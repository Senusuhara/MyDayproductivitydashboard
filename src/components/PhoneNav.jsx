import { useState } from 'react';
import { Drawer } from 'antd';
import { AppstoreOutlined, RightOutlined } from '@ant-design/icons';

const TABS = ['dashboard', 'tasks', 'tracker', 'news'];
const SHORT_LABELS = { dashboard: 'Home' };

/** Bottom tab bar for phones. Pages without a tab are listed under "More". */
export default function PhoneNav({ pages, page, onNavigate }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const others = Object.keys(pages).filter((key) => !TABS.includes(key));

  const go = (key) => {
    setMoreOpen(false);
    onNavigate(key);
  };

  const tab = (key, icon, label, isActive, onClick) => (
    <button
      key={key}
      type="button"
      className={`myday-tab${isActive ? ' myday-tab-active' : ''}`}
      aria-current={isActive ? 'page' : undefined}
      onClick={onClick}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  return (
    <>
      <nav className="myday-tabbar" aria-label="Main">
        {TABS.map((key) =>
          tab(key, pages[key].icon, SHORT_LABELS[key] || pages[key].label, page === key, () => go(key)),
        )}
        {tab('more', <AppstoreOutlined />, 'More', others.includes(page), () => setMoreOpen(true))}
      </nav>
      <Drawer
        title="More"
        placement="bottom"
        height="auto"
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        className="myday-more"
        styles={{ body: { padding: '8px 12px calc(16px + env(safe-area-inset-bottom))' } }}
      >
        {others.map((key) => (
          <button key={key} type="button" className="myday-more-item" onClick={() => go(key)}>
            <span className="myday-more-icon">{pages[key].icon}</span>
            <span style={{ flex: 1 }}>{pages[key].label}</span>
            <RightOutlined style={{ fontSize: 12, opacity: 0.5 }} />
          </button>
        ))}
      </Drawer>
    </>
  );
}
