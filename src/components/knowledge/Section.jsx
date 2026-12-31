import { useState } from 'react';
import { Button, Empty, Input, Tag, Typography } from 'antd';
import { EditOutlined } from '@ant-design/icons';
import { useKnowledge } from '../../context/KnowledgeContext';
import { ENTRIES } from '../../data/knowledge/bank';
import { SECTIONS, VERIFIED_ON } from '../../data/knowledge/structure';
import { longDate, matches, questionsIn, sample } from '../../utils/knowledge';
import { Cards, FactCard, Heading } from './ui';

const PAGE = 12;

/** One knowledge section: its topics as chips and the facts of the chosen one. */
export default function Section({ view, detail, navigate }) {
  const { start } = useKnowledge();
  const [text, setText] = useState('');
  const [shown, setShown] = useState(PAGE);
  const section = SECTIONS[view];
  const topic = section.topics[detail] ? detail : null;
  const list = ENTRIES.filter(
    (e) => e.section === view && (!topic || e.topic === topic) && (!text || matches(text, e.title, e.text)),
  );
  const questions = questionsIn(view, topic);

  const show = (key) => {
    setShown(PAGE);
    navigate(key ? `knowledge/${view}/${key}` : `knowledge/${view}`);
  };
  const practise = () => {
    start({ kind: 'topic', label: topic ? section.topics[topic] : section.label, entries: sample(questions, 10) });
    navigate('knowledge/quiz');
  };

  return (
    <>
      <Heading
        extra={
          <Button type="primary" icon={<EditOutlined />} disabled={!questions.length} onClick={practise}>
            පුහුණු වන්න
          </Button>
        }
      >
        {section.icon} {section.label}
      </Heading>
      <div className="gk-topics">
        <Tag.CheckableTag checked={!topic} onChange={() => show(null)}>සියල්ල</Tag.CheckableTag>
        {Object.entries(section.topics).map(([key, label]) => (
          <Tag.CheckableTag key={key} checked={topic === key} onChange={() => show(key)}>{label}</Tag.CheckableTag>
        ))}
      </div>
      <Input.Search allowClear placeholder="මෙම අංශයේ සොයන්න" value={text} onChange={(e) => setText(e.target.value)} style={{ maxWidth: 420, marginBottom: 16 }} />
      {list.length ? <Cards>{list.slice(0, shown).map((e) => <FactCard key={e.id} entry={e} />)}</Cards> : <Empty description="ගැළපෙන කරුණු හමු නොවීය" />}
      {list.length > shown && (
        <Button block size="large" style={{ marginTop: 16 }} onClick={() => setShown(shown + PAGE)}>
          තව පෙන්වන්න ({list.length - shown})
        </Button>
      )}
      <Typography.Paragraph type="secondary" className="gk-foot">
        මෙම කරුණු MyDay සමඟ එන ස්ථිර දැනුම් එකතුවකි; සජීවී තොරතුරු නොවේ. වෙනස් විය හැකි කරුණු අවසන් වරට පරීක්ෂා කළේ {longDate(VERIFIED_ON)} දින ය.
        {section.refs.length > 0 && ' වැඩිදුර තොරතුරු: '}
        {section.refs.map(([name, url], i) => (
          <span key={url}>
            {i > 0 && ', '}
            <a href={url} target="_blank" rel="noopener noreferrer">{name}</a>
          </span>
        ))}
      </Typography.Paragraph>
    </>
  );
}
