import { useEffect, useState } from 'react';
import { Alert, Button, Empty, Segmented, Select, Skeleton, Typography } from 'antd';
import { EditOutlined, ReloadOutlined } from '@ant-design/icons';
import { useKnowledge } from '../../context/KnowledgeContext';
import { NEWS_LABELS } from '../../data/knowledge/news-labels';
import { fromKey, toKey } from '../../utils/date';
import { longTime, monthName, sample } from '../../utils/knowledge';
import { Cards, Heading, NewsCard } from './ui';

const PAGE = 12;
const RANGES = { today: 'අද', week: 'මෙම සතිය', month: 'මෙම මාසය', archive: 'පැරණි' };

export default function News({ navigate }) {
  const { today, news, start } = useKnowledge();
  const [range, setRange] = useState('week');
  const [category, setCategory] = useState('all');
  const [picked, setPicked] = useState(null);
  const [shown, setShown] = useState(PAGE);
  const { index, months, loading, error, refresh, loadMonth } = news;
  const old = (index?.months || []).filter((m) => m < today.slice(0, 7));
  const archive = picked || old[0];
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (range !== 'archive' || !archive || months[archive]) return;
    setFailed(false);
    loadMonth(archive).catch(() => setFailed(true));
  }, [range, archive, months, loadMonth]);

  const weekStart = toKey(fromKey(today).subtract(6, 'day'));
  const all = Object.values(months).flat();
  const inRange = {
    today: (i) => i.date === today,
    week: (i) => i.date >= weekStart,
    month: (i) => i.date.startsWith(today.slice(0, 7)),
    archive: (i) => i.date.startsWith(archive),
  }[range];
  const list = all
    .filter((i) => inRange(i) && (category === 'all' || i.category === category))
    .sort((a, b) => b.date.localeCompare(a.date) || b.publishedAt.localeCompare(a.publishedAt));
  const questions = list.filter((i) => i.question);

  return (
    <>
      <Heading
        extra={
          questions.length > 0 && (
            <Button
              type="primary"
              icon={<EditOutlined />}
              onClick={() => {
                start({ kind: 'news', label: 'වර්තමාන සිදුවීම් ප්‍රශ්න', entries: sample(questions, 10) });
                navigate('knowledge/quiz');
              }}
            >
              ප්‍රශ්න ({Math.min(10, questions.length)})
            </Button>
          )
        }
      >
        🗞️ දෛනික පුවත් සහ වර්තමාන සිදුවීම්
      </Heading>
      <div className="gk-row gk-between" style={{ marginBottom: 12 }}>
        <Typography.Text type="secondary">
          {index ? `අවසන් යාවත්කාලීනය: ${longTime(index.updatedAt)}` : 'තවම යාවත්කාලීන වී නැත'}
        </Typography.Text>
        <Button icon={<ReloadOutlined spin={loading} />} disabled={loading} onClick={refresh} aria-label="නැවුම් කරන්න" />
      </div>
      {error && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12 }}
          message={index ? 'නවතම පුවත් ලබා ගත නොහැකි විය. අවසන් වරට සුරැකි පුවත් පෙන්වයි.' : 'පුවත් ලබා ගත නොහැකි විය. අන්තර්ජාල සම්බන්ධතාව පරීක්ෂා කරන්න.'}
        />
      )}
      <Segmented
        block
        value={range}
        onChange={(r) => {
          setRange(r);
          setShown(PAGE);
        }}
        options={Object.entries(RANGES).map(([value, label]) => ({ value, label }))}
      />
      <div className="gk-filters" style={{ marginTop: 12 }}>
        <Select
          value={category}
          onChange={setCategory}
          aria-label="වර්ගය"
          options={[{ value: 'all', label: 'සියලු වර්ග' }, ...Object.entries(NEWS_LABELS).map(([value, label]) => ({ value, label }))]}
        />
        {range === 'archive' && old.length > 0 && (
          <Select value={archive} onChange={setPicked} aria-label="මාසය" options={old.map((m) => ({ value: m, label: monthName(m) }))} />
        )}
      </div>
      {failed && range === 'archive' && <Alert type="warning" showIcon message="මෙම මාසයේ පුවත් පූරණය කළ නොහැකි විය." />}
      {list.length > 0 && <Cards>{list.slice(0, shown).map((i) => <NewsCard key={i.id} item={i} />)}</Cards>}
      {list.length === 0 && (loading ? <Skeleton active /> : <Empty description={range === 'today' ? 'අද දිනට පුවත් තවම නැත. “මෙම සතිය” බලන්න.' : 'පුවත් හමු නොවීය'} />)}
      {list.length > shown && (
        <Button block size="large" style={{ marginTop: 16 }} onClick={() => setShown(shown + PAGE)}>
          තව පෙන්වන්න ({list.length - shown})
        </Button>
      )}
      <Typography.Paragraph type="secondary" className="gk-foot">
        පුවත් ස්වයංක්‍රීයව එකතු කරන්නේ සඳහන් කර ඇති මාධ්‍ය ආයතනවලිනි. AI මගින් සකස් කළ සාරාංශ සහ ප්‍රශ්නවල දෝෂ තිබිය හැකි බැවින් වැදගත් කරුණු මූලාශ්‍රයෙන් තහවුරු කර ගන්න.
      </Typography.Paragraph>
    </>
  );
}
