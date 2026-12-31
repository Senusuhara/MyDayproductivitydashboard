/** The submenu of the General Knowledge page. Kept apart from the facts, which load on demand. */
export const KNOWLEDGE_MENU = [
  { key: 'home', label: 'මුල් පිටුව', icon: '🏠' },
  { key: 'daily', label: 'අද දවසේ දැනුම', icon: '✨' },
  { key: 'news', label: 'වර්තමාන සිදුවීම්', icon: '🗞️' },
  { key: 'practice', label: 'විභාග පුහුණුව', icon: '📝' },
  { key: 'revision', label: 'පුනරීක්ෂණය', icon: '🔁' },
  { key: 'progress', label: 'මගේ ප්‍රගතිය', icon: '📈' },
  { key: 'sl', label: 'ශ්‍රී ලංකාව', icon: '🏝️' },
  { key: 'world', label: 'ජාත්‍යන්තර දැනුම', icon: '🌍' },
  { key: 'science', label: 'විද්‍යාව හා තාක්ෂණය', icon: '🔬' },
  { key: 'economy', label: 'ආර්ථිකය හා මූල්‍ය', icon: '💹' },
  { key: 'politics', label: 'දේශපාලනය හා පරිපාලනය', icon: '🏛️' },
  { key: 'sports', label: 'ක්‍රීඩා', icon: '🏅' },
  { key: 'people', label: 'පුද්ගලයන් සහ සම්මාන', icon: '🏆' },
  { key: 'days', label: 'වැදගත් දින', icon: '📅' },
  { key: 'facts', label: 'වැදගත් කරුණු', icon: '💡' },
  { key: 'search', label: 'සෙවීම', icon: '🔍' },
];

/** Shown as chips on every page of the section; the topics are reached from its home page. */
export const MAIN_VIEWS = ['home', 'daily', 'news', 'practice', 'revision', 'progress', 'search'];
export const viewPath = (key) => (key === 'home' ? 'knowledge' : `knowledge/${key}`);
