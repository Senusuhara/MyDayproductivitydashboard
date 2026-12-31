import { useMemo, useState } from 'react';
import { Button, DatePicker, Empty, Input, Select, Typography } from 'antd';
import { useKnowledge } from '../../context/KnowledgeContext';
import { ENTRIES } from '../../data/knowledge/bank';
import { SECTIONS } from '../../data/knowledge/structure';
import { toKey } from '../../utils/date';
import { isNewsId, matches, monthName } from '../../utils/knowledge';
import { Cards, FactCard, Heading, NewsCard } from './ui';

const PAGE = 12;

/** Searches facts, important days, questions and all loaded current affairs. */
export default function Search({ detail, navigate }) {
  const { news } = useKnowledge();
  const query = useMemo(() => {
    try {
      return decodeURIComponent(detail || '');
    } catch {
      return detail;
    }
  }, [detail]);
  const [text, setText] = useState(query);
  const [section, setSection] = useState('all');
  const [range, setRange] = useState(null);
  const [shown, setShown] = useState(PAGE);
  const older = (news.index?.months || []).find((m) => !news.months[m]);

  const from = range?.[0] && toKey(range[0]);
  const to = range?.[1] && toKey(range[1]);
  const isActive = Boolean(text.trim() || range);
  const results = useMemo(() => {
    if (!isActive) return [];
    const facts = ENTRIES.filter((e) => {
      if (section !== 'all' && e.section !== section) return false;
      // Only dated entries can match a period: important days return every year.
      if (from && !(e.day && [from, to].some((d) => `${d.slice(0, 4)}-${e.day}` >= from && `${d.slice(0, 4)}-${e.day}` <= to))) return false;
      return matches(text, e.title, e.text, e.question?.q);
    });
    const items = Object.values(news.months).flat().filter(
      (i) => (section === 'all' || section === 'news') && (!from || (i.date >= from && i.date <= to)) && matches(text, i.title, i.summary, i.why, i.question?.q),
    );
    return [...items.sort((a, b) => b.date.localeCompare(a.date)), ...facts];
  }, [isActive, section, from, to, text, news.months]);

  return (
    <>
      <Heading>🔍 සෙවීම</Heading>
      <Input.Search
        size="large"
        allowClear
        autoFocus
        value={text}
        placeholder="උදා: නොබෙල්, මහවැලි, ජපානය, 1948"
        aria-label="සොයන්න"
        onChange={(e) => {
          setText(e.target.value);
          setShown(PAGE);
        }}
        onSearch={(t) => navigate(t.trim() ? `knowledge/search/${encodeURIComponent(t.trim())}` : 'knowledge/search')}
      />
      <div className="gk-filters" style={{ marginTop: 12 }}>
        <Select
          value={section}
          onChange={setSection}
          aria-label="අංශය"
          options={[
            { value: 'all', label: 'සියලු අංශ' },
            { value: 'news', label: 'වර්තමාන සිදුවීම්' },
            ...Object.entries(SECTIONS).map(([value, s]) => ({ value, label: s.label })),
          ]}
        />
        <DatePicker.RangePicker value={range} onChange={setRange} inputReadOnly placeholder={['ආරම්භක දිනය', 'අවසන් දිනය']} />
      </div>
      {isActive && <Typography.Paragraph type="secondary">ප්‍රතිඵල {results.length}ක් හමු විය</Typography.Paragraph>}
      {results.length > 0 && (
        <Cards>{results.slice(0, shown).map((e) => (isNewsId(e.id) ? <NewsCard key={e.id} item={e} /> : <FactCard key={e.id} entry={e} />))}</Cards>
      )}
      {results.length === 0 && <Empty description={isActive ? 'ගැළපෙන ප්‍රතිඵල නැත. වෙනත් වචනයක් උත්සාහ කරන්න.' : 'සෙවීමට වචනයක් ටයිප් කරන්න'} />}
      {results.length > shown && (
        <Button block size="large" style={{ marginTop: 16 }} onClick={() => setShown(shown + PAGE)}>තව පෙන්වන්න ({results.length - shown})</Button>
      )}
      {isActive && older && ['all', 'news'].includes(section) && (
        <Button block style={{ marginTop: 12 }} onClick={() => news.loadMonth(older).catch(() => {})}>
          {monthName(older)} පුවත් ද සොයන්න
        </Button>
      )}
    </>
  );
}
