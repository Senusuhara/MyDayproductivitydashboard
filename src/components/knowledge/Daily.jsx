import { useState } from 'react';
import { Button, Space } from 'antd';
import { CheckCircleFilled, LeftOutlined, RightOutlined } from '@ant-design/icons';
import { useKnowledge } from '../../context/KnowledgeContext';
import { daysOn, factsOf, quizOf } from '../../data/knowledge/daily';
import { fromKey, toKey } from '../../utils/date';
import { longDate } from '../../utils/knowledge';
import { Cards, FactCard, Heading } from './ui';

export default function Daily({ navigate }) {
  const { today, progress, markRead, start } = useKnowledge();
  const [date, setDate] = useState(today);
  const isToday = date === today;
  const read = Boolean(progress.days[today]?.read);
  const move = (n) => setDate(toKey(fromKey(date).add(n, 'day')));
  const special = daysOn(date);

  return (
    <>
      <div className="gk-date">
        <Button icon={<LeftOutlined />} aria-label="පෙර දිනය" onClick={() => move(-1)} />
        <b>{isToday ? 'අද · ' : ''}{longDate(date)}</b>
        <Button icon={<RightOutlined />} aria-label="ඊළඟ දිනය" disabled={isToday} onClick={() => move(1)} />
      </div>
      {special.length > 0 && (
        <>
          <Heading>📅 මෙම දිනයේ වැදගත්කම</Heading>
          <Cards>{special.map((e) => <FactCard key={e.id} entry={e} />)}</Cards>
        </>
      )}
      <Heading>✨ දැනුම් කරුණු</Heading>
      <Cards>{factsOf(date).map((e, i) => <FactCard key={e.id} entry={e} number={i + 1} />)}</Cards>
      <Space wrap style={{ marginTop: 20 }}>
        {isToday && (
          <Button size="large" type={read ? 'default' : 'primary'} disabled={read} icon={<CheckCircleFilled />} onClick={markRead}>
            {read ? 'අද කරුණු කියවා අවසන්' : 'කියවා අවසන්'}
          </Button>
        )}
        <Button
          size="large"
          onClick={() => {
            start(
              isToday
                ? { kind: 'daily', label: 'දෛනික ප්‍රශ්නාවලිය', entries: quizOf(date) }
                : { kind: 'topic', label: `${longDate(date)} ප්‍රශ්නාවලිය`, entries: quizOf(date) },
            );
            navigate('knowledge/quiz');
          }}
        >
          ප්‍රශ්න 10 කරන්න
        </Button>
      </Space>
    </>
  );
}
