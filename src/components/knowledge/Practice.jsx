import { useState } from 'react';
import { Alert, Button, Card, Col, Row, Segmented, Select, Switch, Typography } from 'antd';
import { useKnowledge } from '../../context/KnowledgeContext';
import { quizOf } from '../../data/knowledge/daily';
import { SECTIONS } from '../../data/knowledge/structure';
import { questionsIn, sample } from '../../utils/knowledge';

const TOPICS = Object.entries(SECTIONS).map(([key, s]) => ({
  label: `${s.icon} ${s.label}`,
  title: s.label,
  options: [
    { value: key, label: `${s.label} – සියල්ල` },
    ...Object.entries(s.topics).map(([topic, label]) => ({ value: `${key}/${topic}`, label })),
  ],
}));

export default function Practice({ navigate }) {
  const { today, stats, quiz, start } = useKnowledge();
  const [picked, setPicked] = useState('sl');
  const [timed, setTimed] = useState(false);
  const [size, setSize] = useState(25);
  const done = stats.quizzes.find((q) => q.kind === 'daily' && q.date === today);
  const [section, topic] = picked.split('/');
  const pool = questionsIn(section, topic);

  const go = (options) => {
    start(options);
    navigate('knowledge/quiz');
  };

  return (
    <>
      {quiz && !quiz.doneAt && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message={`නිම නොකළ ප්‍රශ්නාවලියක් ඇත: ${quiz.label}`}
          description="අලුතින් ආරම්භ කළහොත් මෙය ඉවත් වේ."
          action={<Button type="primary" onClick={() => navigate('knowledge/quiz')}>දිගටම කරන්න</Button>}
        />
      )}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="☀️ දෛනික ප්‍රශ්නාවලිය" className="gk-full">
            <p>සෑම දිනකම අලුත් ප්‍රශ්න 10ක්. පිළිතුර සහ පැහැදිලි කිරීම වහාම පෙන්වයි.</p>
            {done && <p><b>අද ලකුණු: {done.right}/{done.total}</b></p>}
            <Button type="primary" size="large" onClick={() => go({ kind: 'daily', label: 'දෛනික ප්‍රශ්නාවලිය', entries: quizOf(today) })}>
              {done ? 'නැවත කරන්න' : 'ආරම්භ කරන්න'}
            </Button>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="🎯 මාතෘකාව අනුව" className="gk-full">
            <Select
              showSearch
              optionFilterProp="label"
              value={picked}
              onChange={setPicked}
              options={TOPICS}
              aria-label="මාතෘකාව"
              style={{ width: '100%', marginBottom: 12 }}
            />
            <label className="gk-row" style={{ marginBottom: 12 }}>
              <Switch checked={timed} onChange={setTimed} /> විභාග ආකාරයට (කාලය සමඟ, පිළිතුරු අවසානයේ)
            </label>
            <Button
              type="primary"
              size="large"
              onClick={() => {
                const entries = sample(pool, 10);
                go({ kind: 'topic', label: SECTIONS[section].topics[topic] || SECTIONS[section].label, entries, exam: timed, minutes: timed ? entries.length : null });
              }}
            >
              ප්‍රශ්න {Math.min(10, pool.length)}ක් කරන්න
            </Button>
          </Card>
        </Col>
        <Col span={24}>
          <Card title="🏆 විභාග ආකාරයේ මිශ්‍ර පරීක්ෂණය">
            <p>සියලු අංශවලින් අහඹු ප්‍රශ්න. ප්‍රශ්නයකට මිනිත්තුවක් බැගින් ලැබේ. ප්‍රතිඵල සහ පැහැදිලි කිරීම් ඉදිරිපත් කළ පසු පෙන්වයි.</p>
            <Segmented
              size="large"
              value={size}
              onChange={setSize}
              options={[25, 50, 100].map((n) => ({ value: n, label: `ප්‍රශ්න ${n}` }))}
              style={{ marginBottom: 16 }}
            />
            <br />
            <Button
              type="primary"
              size="large"
              onClick={() => go({ kind: 'mixed', label: `මිශ්‍ර පරීක්ෂණය (${size})`, entries: sample(questionsIn(), size), exam: true, minutes: size })}
            >
              විභාගය ආරම්භ කරන්න (මිනිත්තු {size})
            </Button>
          </Card>
        </Col>
      </Row>
      <Typography.Paragraph type="secondary" className="gk-foot">
        ප්‍රශ්න බැංකුවේ ප්‍රශ්න {questionsIn().length}ක් ඇත. ඊට අමතරව වර්තමාන සිදුවීම් ප්‍රශ්න “වර්තමාන සිදුවීම්” අංශයෙන් ලබා ගත හැක.
      </Typography.Paragraph>
    </>
  );
}
