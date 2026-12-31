import { Button, Card, Col, Input, Progress, Row, Skeleton, Statistic, Switch, Typography } from 'antd';
import { ArrowRightOutlined, FireFilled } from '@ant-design/icons';
import { useState } from 'react';
import { KNOWLEDGE_NOTICE_KEY } from '../../constants';
import { useKnowledge } from '../../context/KnowledgeContext';
import { daysOn, factsOf, quizOf } from '../../data/knowledge/daily';
import { SECTIONS } from '../../data/knowledge/structure';
import { viewPath } from '../../data/knowledge/menu';
import { longDate, questionsIn } from '../../utils/knowledge';
import { Heading } from './ui';
import KnowledgePush from './KnowledgePush';

const SHORT_DAY = (item) => longDate(item.date).slice(5);

export default function Home({ navigate }) {
  const { today, progress, stats, news, start } = useKnowledge();
  const [notice, setNotice] = useState(() => localStorage.getItem(KNOWLEDGE_NOTICE_KEY) !== 'off');
  const facts = factsOf(today);
  const special = daysOn(today);
  const read = Boolean(progress.days[today]?.read);
  const daily = stats.quizzes.find((q) => q.kind === 'daily' && q.date === today);
  const latest = Object.values(news.months).flat().sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 4);

  const startDaily = () => {
    start({ kind: 'daily', label: 'දෛනික ප්‍රශ්නාවලිය', entries: quizOf(today) });
    navigate('knowledge/quiz');
  };

  return (
    <>
      <section className="gk-hero">
        <div className="gk-hero-top">
          <span>{longDate(today)}</span>
          <span title="අඛණ්ඩ දින ගණන">
            <FireFilled /> දින {stats.streak}
          </span>
        </div>
        <h2>අද දවසේ දැනුම</h2>
        <ul>
          {facts.slice(0, 3).map((f) => (
            <li key={f.id}>{f.title}</li>
          ))}
        </ul>
        {special.map((d) => (
          <p key={d.id} className="gk-hero-day">📅 අද: {d.title.split(': ').slice(1).join(': ')}</p>
        ))}
        <Button size="large" onClick={() => navigate('knowledge/daily')}>
          {read ? 'නැවත කියවන්න' : `කරුණු ${facts.length}ම කියවන්න`} <ArrowRightOutlined />
        </Button>
      </section>

      <Input.Search
        size="large"
        allowClear
        enterButton
        placeholder="කරුණු, රටවල්, පුවත්, ප්‍රශ්න සොයන්න"
        aria-label="සොයන්න"
        style={{ margin: '16px 0' }}
        onSearch={(text) => text.trim() && navigate(`knowledge/search/${encodeURIComponent(text.trim())}`)}
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="📝 අද ප්‍රශ්නාවලිය" className="gk-full">
            {daily ? (
              <div className="gk-row">
                <Progress type="circle" size={76} percent={Math.round((daily.right / daily.total) * 100)} format={() => `${daily.right}/${daily.total}`} />
                <div>
                  <b>අද ප්‍රශ්නාවලිය නිම කළා! 🎉</b>
                  <br />
                  <Button type="link" style={{ padding: 0 }} onClick={() => navigate('knowledge/practice')}>
                    තවත් පුහුණු වන්න
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <p>ප්‍රශ්න 10ක්. සෑම පිළිතුරකටම පැහැදිලි කිරීමක් ලැබේ.</p>
                <Button type="primary" size="large" onClick={startDaily}>ආරම්භ කරන්න</Button>
              </>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="📈 මගේ ප්‍රගතිය" className="gk-full" extra={<Button type="link" onClick={() => navigate('knowledge/progress')}>විස්තර</Button>}>
            <Row gutter={8}>
              <Col span={8}><Statistic title="පිළිතුරු" value={stats.attempted} /></Col>
              <Col span={8}><Statistic title="නිවැරදි" value={stats.accuracy} suffix="%" /></Col>
              <Col span={8}><Statistic title="ප්‍රශ්නාවලි" value={stats.quizzes.length} /></Col>
            </Row>
          </Card>
        </Col>
      </Row>

      <Heading extra={<Button type="link" onClick={() => navigate('knowledge/news')}>සියල්ල</Button>}>🗞️ නවතම වර්තමාන සිදුවීම්</Heading>
      <Card>
        {latest.length === 0 && (news.loading ? <Skeleton active /> : <Typography.Text type="secondary">පුවත් තවම ලබා ගෙන නැත. මීළඟ යාවත්කාලීනයෙන් පසු මෙහි දිස් වේ.</Typography.Text>)}
        {latest.map((item) => (
          <button key={item.id} type="button" className="gk-headline" onClick={() => navigate('knowledge/news')}>
            <b>{item.title}</b>
            <small>{SHORT_DAY(item)} · {item.source}</small>
          </button>
        ))}
      </Card>

      <Heading>📚 දැනුම් අංශ</Heading>
      <div className="gk-sections">
        {Object.entries(SECTIONS).map(([key, s]) => (
          <button key={key} type="button" className={`gk-section gk-c-${key}`} onClick={() => navigate(viewPath(key))}>
            <span className="gk-section-icon">{s.icon}</span>
            <b>{s.label}</b>
            <small>{s.about}</small>
            <small>ප්‍රශ්න {questionsIn(key).length}</small>
          </button>
        ))}
      </div>

      <Heading>🔔 දෛනික නිවේදනය</Heading>
      <Card>
        <label className="gk-row gk-between">
          <span>දිනකට වරක්, MyDay විවෘත කළ විට අද දවසේ දැනුම මතක් කරන්න</span>
          <Switch
            checked={notice}
            onChange={(on) => {
              if (on) localStorage.removeItem(KNOWLEDGE_NOTICE_KEY);
              else localStorage.setItem(KNOWLEDGE_NOTICE_KEY, 'off');
              setNotice(on);
            }}
          />
        </label>
        <KnowledgePush />
      </Card>
    </>
  );
}
