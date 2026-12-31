import { useEffect, useState } from 'react';
import { Button, Card, Empty, Popconfirm, Progress, Segmented, Tag } from 'antd';
import { CheckCircleFilled, ClockCircleOutlined, CloseCircleFilled, CloseOutlined } from '@ant-design/icons';
import { useKnowledge } from '../../context/KnowledgeContext';
import { VERIFIED_ON } from '../../data/knowledge/structure';
import { longDate, scoreOf } from '../../utils/knowledge';
import celebrate from '../../utils/celebrate';
import { Flags } from './ui';

const LETTERS = ['A', 'B', 'C', 'D'];
const clock = (ms) => {
  const secs = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
};

function Timer({ endsAt, onEnd }) {
  const [now, setNow] = useState(Date.now);
  const left = endsAt - now;
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (left <= 0) onEnd();
  }, [left, onEnd]);
  return (
    <Tag color={left < 60000 ? 'red' : 'green'} icon={<ClockCircleOutlined />} className="gk-timer">
      {clock(left)}
    </Tag>
  );
}

function Options({ item, chosen, reveal, onChoose }) {
  return (
    <div className="gk-options">
      {item.options.map((text, i) => {
        let state = '';
        if (reveal && i === item.answer) state = ' gk-right';
        else if (reveal && i === chosen) state = ' gk-wrong';
        else if (i === chosen) state = ' gk-chosen';
        return (
          <button key={text} type="button" className={`gk-option${state}`} aria-pressed={i === chosen} disabled={reveal} onClick={() => onChoose?.(i)}>
            <span>{LETTERS[i]}</span>
            {text}
            {state === ' gk-right' && <CheckCircleFilled aria-label="නිවැරදි" />}
            {state === ' gk-wrong' && <CloseCircleFilled aria-label="වැරදි" />}
          </button>
        );
      })}
    </div>
  );
}

const Explanation = ({ item }) => (
  <div className="gk-explain">
    <b>{item.title}</b>
    <p>{item.why}</p>
    {item.changes && <small>කාලයත් සමඟ වෙනස් විය හැක · පරීක්ෂා කළේ {longDate(VERIFIED_ON)}</small>}
    {item.link && <a href={item.link} target="_blank" rel="noopener noreferrer">මූලාශ්‍රය බලන්න</a>}
  </div>
);

function Results({ quiz, navigate }) {
  const { closeQuiz } = useKnowledge();
  const [filter, setFilter] = useState('all');
  const right = scoreOf(quiz);
  const total = quiz.items.length;
  const skipped = quiz.items.filter((_, i) => quiz.answers[i] === undefined).length;
  const percent = Math.round((right / total) * 100);
  useEffect(() => {
    if (percent >= 80 && Date.now() - quiz.doneAt < 3000) celebrate();
  }, [percent, quiz.doneAt]);
  const leave = (path) => {
    closeQuiz();
    navigate(path);
  };

  return (
    <>
      <Card className="gk-result">
        <Progress type="circle" percent={percent} format={() => `${right}/${total}`} strokeColor={percent < 50 ? '#d97706' : undefined} />
        <h2>{percent >= 80 ? 'විශිෂ්ටයි! 🎉' : percent >= 50 ? 'හොඳයි! තව ටිකක් පුහුණු වෙමු 💪' : 'උත්සාහය අත් නොහරින්න 🌱'}</h2>
        <p>
          නිවැරදි {right} · වැරදි {total - right - skipped} · පිළිතුරු නොදුන් {skipped} · ගත වූ කාලය {clock(quiz.doneAt - quiz.startedAt)}
        </p>
        <Button type="primary" size="large" onClick={() => leave('knowledge/practice')}>තවත් පුහුණු වන්න</Button>{' '}
        <Button size="large" onClick={() => leave('knowledge')}>මුල් පිටුවට</Button>
      </Card>
      <Segmented
        value={filter}
        onChange={setFilter}
        style={{ margin: '16px 0' }}
        options={[{ value: 'all', label: 'සියල්ල' }, { value: 'wrong', label: `වැරදුණු ඒවා (${total - right})` }]}
      />
      {quiz.items.map((item, i) =>
        filter === 'wrong' && quiz.answers[i] === item.answer ? null : (
          <Card key={item.id} className="gk-review">
            <div className="gk-fact-top">
              <Tag bordered={false}>{i + 1}{quiz.answers[i] === undefined && ' · පිළිතුරක් දී නැත'}</Tag>
              <Flags id={item.id} />
            </div>
            <h4>{item.q}</h4>
            <Options item={item} chosen={quiz.answers[i]} reveal />
            <Explanation item={item} />
          </Card>
        ),
      )}
    </>
  );
}

export default function Quiz({ navigate }) {
  const { quiz, choose, goTo, finish, closeQuiz } = useKnowledge();
  if (!quiz) {
    return (
      <Empty description="ප්‍රශ්නාවලියක් ආරම්භ කර නැත">
        <Button type="primary" onClick={() => navigate('knowledge/practice')}>විභාග පුහුණුවට යන්න</Button>
      </Empty>
    );
  }
  if (quiz.doneAt) return <Results quiz={quiz} navigate={navigate} />;

  const { items, index, answers, exam } = quiz;
  const item = items[index];
  const chosen = answers[index];
  const reveal = !exam && chosen !== undefined;
  const given = Object.keys(answers).length;
  const isLast = index === items.length - 1;

  return (
    <div className="gk-quiz">
      <div className="gk-row gk-between">
        <b>{quiz.label}</b>
        <span>
          {quiz.endsAt && <Timer endsAt={quiz.endsAt} onEnd={() => finish(quiz)} />}
          <Popconfirm
            title="ප්‍රශ්නාවලියෙන් ඉවත් වන්නද?"
            description={exam ? 'මෙම විභාගයේ පිළිතුරු සුරැකෙන්නේ නැත.' : 'දුන් පිළිතුරු ප්‍රගතියට එක් වී ඇත.'}
            okText="ඉවත් වන්න"
            cancelText="දිගටම කරන්න"
            onConfirm={() => {
              closeQuiz();
              navigate('knowledge/practice');
            }}
          >
            <Button type="text" icon={<CloseOutlined />} aria-label="ඉවත් වන්න" />
          </Popconfirm>
        </span>
      </div>
      <Progress percent={((exam ? given : index + (reveal ? 1 : 0)) / items.length) * 100} showInfo={false} />
      <Card key={index} className="gk-question">
        <div className="gk-fact-top">
          <Tag bordered={false} color="green">ප්‍රශ්නය {index + 1} / {items.length}</Tag>
          <Flags id={item.id} />
        </div>
        <h3>{item.q}</h3>
        <Options item={item} chosen={chosen} reveal={reveal} onChoose={(i) => choose(quiz, i)} />
        {reveal && <Explanation item={item} />}
      </Card>
      <div className="gk-row gk-between gk-nav">
        <Button size="large" disabled={index === 0} onClick={() => goTo(quiz, index - 1)}>පෙර</Button>
        {isLast && !exam && <Button size="large" type="primary" disabled={given < items.length} onClick={() => finish(quiz)}>ප්‍රතිඵල බලන්න</Button>}
        {!isLast && <Button size="large" type="primary" disabled={!exam && !reveal} onClick={() => goTo(quiz, index + 1)}>ඊළඟ</Button>}
        {isLast && exam && <span />}
      </div>
      {exam && (
        <Card size="small" title={`පිළිතුරු දුන්: ${given} / ${items.length}`} style={{ marginTop: 16 }}>
          <div className="gk-palette">
            {items.map((q, i) => (
              <button
                key={q.id}
                type="button"
                aria-label={`ප්‍රශ්නය ${i + 1}`}
                className={`${answers[i] !== undefined ? 'gk-given' : ''}${i === index ? ' gk-now' : ''}`}
                onClick={() => goTo(quiz, i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <Popconfirm
            title="පිළිතුරු ඉදිරිපත් කරන්නද?"
            description={given < items.length ? `ප්‍රශ්න ${items.length - given}කට තවම පිළිතුරු දී නැත.` : 'සියලු ප්‍රශ්නවලට පිළිතුරු දී ඇත.'}
            okText="ඉදිරිපත් කරන්න"
            cancelText="ආපසු"
            onConfirm={() => finish(quiz)}
          >
            <Button type="primary" size="large" block>පිළිතුරු ඉදිරිපත් කරන්න</Button>
          </Popconfirm>
        </Card>
      )}
    </div>
  );
}
