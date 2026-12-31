const SHORT_LABELS = { dashboard: 'Home', knowledge: 'දැනුම' };

/** Bottom tab bar for phones. */
export default function PhoneNav({ pages, page, onNavigate }) {
  return (
    <nav className="myday-tabbar" aria-label="Main">
      {Object.entries(pages).map(([key, { icon, label }]) => (
        <button
          key={key}
          type="button"
          className={`myday-tab${page === key ? ' myday-tab-active' : ''}`}
          aria-current={page === key ? 'page' : undefined}
          onClick={() => onNavigate(key)}
        >
          {icon}
          <span>{SHORT_LABELS[key] || label}</span>
        </button>
      ))}
    </nav>
  );
}
