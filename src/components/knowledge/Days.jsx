import { useState } from 'react';
import { Button, Card, Empty, Select } from 'antd';
import { EditOutlined } from '@ant-design/icons';
import { useKnowledge } from '../../context/KnowledgeContext';
import { ENTRIES, MONTHS, UPCOMING } from '../../data/knowledge/bank';
import { SECTIONS } from '../../data/knowledge/structure';
import { fromKey } from '../../utils/date';
import { longDate, questionsIn, sample } from '../../utils/knowledge';
import { Cards, FactCard, Heading } from './ui';

const DAYS = ENTRIES.filter((e) => e.day).sort((a, b) => a.day.localeCompare(b.day));

export default function Days({ navigate }) {
  const { today, start } = useKnowledge();
  const [month, setMonth] = useState(today.slice(5, 7));
  const [kind, setKind] = useState('all');
  const list = DAYS.filter((e) => (month === 'all' || e.day.startsWith(month)) && (kind === 'all' || e.topic === kind));
  const now = today.slice(5);
  const next = [...DAYS.filter((e) => e.day >= now), ...DAYS.filter((e) => e.day < now)].slice(0, 4);
  const events = UPCOMING.filter((e) => (e.end || e.start) >= today);

  return (
    <>
      <Heading
        extra={
          <Button
            type="primary"
            icon={<EditOutlined />}
            onClick={() => {
              start({ kind: 'topic', label: SECTIONS.days.label, entries: sample(questionsIn('days'), 10) });
              navigate('knowledge/quiz');
            }}
          >
            පුහුණු වන්න
          </Button>
        }
      >
        📅 ඊළඟට එන වැදගත් දින
      </Heading>
      <Cards>{next.map((e) => <FactCard key={e.id} entry={e} />)}</Cards>

      <Heading>🏟️ ඉදිරි ප්‍රධාන සිදුවීම්</Heading>
      <Card>
        {events.map((e) => (
          <div key={e.name} className="gk-event">
            <b>{e.name}</b>
            <span>{longDate(e.start)}{e.end && ` – ${longDate(e.end)}`}</span>
            <small>{e.note} · තව දින {fromKey(e.start).diff(fromKey(today), 'day').toLocaleString()} (දින වෙනස් විය හැක)</small>
          </div>
        ))}
      </Card>

      <Heading>🗓️ දින දර්ශනය</Heading>
      <div className="gk-filters">
        <Select
          value={month}
          onChange={setMonth}
          aria-label="මාසය"
          options={[{ value: 'all', label: 'සියලු මාස' }, ...MONTHS.map((label, i) => ({ value: String(i + 1).padStart(2, '0'), label }))]}
        />
        <Select
          value={kind}
          onChange={setKind}
          aria-label="වර්ගය"
          options={[{ value: 'all', label: 'සියලු වර්ග' }, ...Object.entries(SECTIONS.days.topics).map(([value, label]) => ({ value, label }))]}
        />
      </div>
      {list.length ? <Cards>{list.map((e) => <FactCard key={e.id} entry={e} />)}</Cards> : <Empty description="මෙම තේරීමට ගැළපෙන දින නැත" />}
    </>
  );
}
