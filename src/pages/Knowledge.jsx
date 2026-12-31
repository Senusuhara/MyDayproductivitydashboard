import { useEffect, useRef } from 'react';
import { Alert, Button, ConfigProvider, Spin } from 'antd';
import siLK from 'antd/locale/si_LK';
import 'dayjs/locale/si'; // registered only; the rest of the app stays in English
import { KnowledgeProvider, useKnowledge } from '../context/KnowledgeContext';
import { KNOWLEDGE_MENU, MAIN_VIEWS, viewPath } from '../data/knowledge/menu';
import { SECTIONS } from '../data/knowledge/structure';
import Daily from '../components/knowledge/Daily';
import Days from '../components/knowledge/Days';
import Home from '../components/knowledge/Home';
import News from '../components/knowledge/News';
import Practice from '../components/knowledge/Practice';
import ProgressView from '../components/knowledge/ProgressView';
import Quiz from '../components/knowledge/Quiz';
import Revision from '../components/knowledge/Revision';
import Search from '../components/knowledge/Search';
import Section from '../components/knowledge/Section';
import '../components/knowledge/knowledge.css';

const FONT = { token: { fontFamily: "'MyDay Sinhala', 'Iskoola Pota', 'Nirmala UI', 'Sinhala Sangam MN', system-ui, sans-serif", fontSize: 15 } };
const VIEWS = { home: Home, daily: Daily, news: News, practice: Practice, revision: Revision, progress: ProgressView, search: Search, quiz: Quiz, days: Days };

function Views({ view, detail, navigate }) {
  const { progress, stats, error } = useKnowledge();
  const chips = useRef(null);
  const current = VIEWS[view] || SECTIONS[view] ? view : 'home';

  useEffect(() => {
    const row = chips.current;
    const active = row?.querySelector('.gk-tab-on');
    if (active) row.scrollLeft = active.offsetLeft - row.clientWidth / 2 + active.clientWidth / 2;
  }, [current, progress]);

  if (error) {
    return (
      <Alert
        type="error"
        showIcon
        message="ඔබගේ ප්‍රගතිය විවෘත කළ නොහැකි විය"
        description={error}
        action={<Button onClick={() => window.location.reload()}>නැවත උත්සාහ කරන්න</Button>}
      />
    );
  }
  if (!progress || !stats) return <Spin size="large" style={{ display: 'block', margin: '80px auto' }} />;

  const View = VIEWS[current] || Section;
  return (
    <>
      {current !== 'quiz' && (
        <nav className="gk-tabs" ref={chips} aria-label="සාමාන්‍ය දැනුම">
          {KNOWLEDGE_MENU.filter((m) => MAIN_VIEWS.includes(m.key)).map((m) => (
            <button
              key={m.key}
              type="button"
              className={current === m.key ? 'gk-tab-on' : ''}
              aria-current={current === m.key ? 'page' : undefined}
              onClick={() => navigate(viewPath(m.key))}
            >
              {m.icon} {m.label}
            </button>
          ))}
        </nav>
      )}
      <div key={current} className="myday-page">
        <View view={current} detail={detail} navigate={navigate} />
      </div>
    </>
  );
}

/** Sinhala general knowledge and exam practice. */
export default function Knowledge(props) {
  return (
    <ConfigProvider locale={siLK} theme={FONT}>
      <div className="gk" lang="si">
        <KnowledgeProvider>
          <Views {...props} />
        </KnowledgeProvider>
      </div>
    </ConfigProvider>
  );
}
