import { useEffect, useMemo, useState } from 'react';
import { Button, Empty, Segmented, Skeleton } from 'antd';
import { EditOutlined } from '@ant-design/icons';
import { useKnowledge } from '../../context/KnowledgeContext';
import { BY_ID } from '../../data/knowledge/bank';
import { isNewsId, newsMonth, sample } from '../../utils/knowledge';
import { Cards, FactCard, Heading, NewsCard } from './ui';

const LISTS = {
  wrong: { label: 'වැරදුණු', empty: 'වැරදුණු ප්‍රශ්න නැත. ඉතා හොඳයි! 🎉' },
  marked: { label: 'සලකුණු කළ', empty: '📌 සලකුණ භාවිතයෙන් ප්‍රශ්න මෙහි එක් කරන්න.' },
  favourites: { label: 'ප්‍රියතම', empty: '♡ සලකුණ භාවිතයෙන් කරුණු මෙහි එක් කරන්න.' },
  done: { label: 'කළ ප්‍රශ්න', empty: 'ඔබ තවම ප්‍රශ්න කර නැත.' },
};
const PAGE = 12;

/** Turns saved ids into facts and news items; older news months are loaded when needed. */
function useEntries(ids) {
  const { news } = useKnowledge();
  const { index, months, loadMonth } = news;
  const [tried, setTried] = useState([]);
  const needed = [...new Set(ids.filter(isNewsId).map(newsMonth))].filter((m) => !months[m] && !tried.includes(m));
  const next = index ? needed[0] : null;
  useEffect(() => {
    if (next) loadMonth(next).catch(() => {}).finally(() => setTried((t) => [...t, next]));
  }, [next, loadMonth]);
  const byId = useMemo(() => new Map(Object.values(months).flat().map((i) => [i.id, i])), [months]);
  return { entries: ids.map((id) => BY_ID.get(id) || byId.get(id)).filter(Boolean), loading: Boolean(next) };
}

export default function Revision({ detail, navigate }) {
  const { progress, stats, start } = useKnowledge();
  const [shown, setShown] = useState(PAGE);
  const current = LISTS[detail] ? detail : 'wrong';
  const newest = (flags) => Object.entries(flags).sort((a, b) => b[1].localeCompare(a[1])).map(([id]) => id);
  const ids = {
    wrong: stats.wrongIds,
    marked: newest(progress.marked),
    favourites: newest(progress.favourites),
    done: stats.answeredIds,
  };
  const { entries, loading } = useEntries(ids[current]);
  const questions = entries.filter((e) => e.question);

  return (
    <>
      <Heading
        extra={
          <Button
            type="primary"
            icon={<EditOutlined />}
            disabled={!questions.length}
            onClick={() => {
              start({ kind: 'revision', label: `පුනරීක්ෂණය: ${LISTS[current].label}`, entries: sample(questions, 20) });
              navigate('knowledge/quiz');
            }}
          >
            ප්‍රශ්න කරන්න ({Math.min(20, questions.length)})
          </Button>
        }
      >
        🔁 පුනරීක්ෂණය
      </Heading>
      <Segmented
        block
        value={current}
        onChange={(key) => {
          setShown(PAGE);
          navigate(`knowledge/revision/${key}`);
        }}
        options={Object.entries(LISTS).map(([value, l]) => ({ value, label: `${l.label} ${ids[value].length}` }))}
        style={{ marginBottom: 16 }}
      />
      {entries.length > 0 && (
        <Cards>
          {entries.slice(0, shown).map((e) => (isNewsId(e.id) ? <NewsCard key={e.id} item={e} /> : <FactCard key={e.id} entry={e} />))}
        </Cards>
      )}
      {entries.length === 0 && (loading ? <Skeleton active /> : <Empty description={LISTS[current].empty} />)}
      {entries.length > shown && (
        <Button block size="large" style={{ marginTop: 16 }} onClick={() => setShown(shown + PAGE)}>
          තව පෙන්වන්න ({entries.length - shown})
        </Button>
      )}
    </>
  );
}
