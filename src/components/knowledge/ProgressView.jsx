import { Alert, Button, Card, Col, Empty, Progress, Row, Statistic, Typography } from 'antd';
import { FireFilled } from '@ant-design/icons';
import { useAccount } from '../../context/AccountContext';
import { useKnowledge } from '../../context/KnowledgeContext';
import { SECTIONS, TOPIC_SECTION, topicLabel } from '../../data/knowledge/structure';
import { lastNDays } from '../../utils/date';
import { longDate, questionsIn, sample } from '../../utils/knowledge';
import { Heading } from './ui';

const sectionLabel = (key) => (key === 'news' ? '🗞️ වර්තමාන සිදුවීම්' : `${SECTIONS[key].icon} ${SECTIONS[key].label}`);

export default function ProgressView({ navigate }) {
  const { today, progress, stats, start } = useKnowledge();
  const { status } = useAccount();
  const numbers = [
    ['අඛණ්ඩ දින', stats.streak, <FireFilled key="f" style={{ color: '#f97316' }} />],
    ['පිළිතුරු දුන්', stats.attempted],
    ['නිවැරදි', stats.right],
    ['වැරදි', stats.wrong],
    ['නිවැරදි ප්‍රතිශතය', `${stats.accuracy}%`],
    ['නිම කළ ප්‍රශ්නාවලි', stats.quizzes.length],
    ['ප්‍රියතම කරුණු', Object.keys(progress.favourites).length],
    ['සුරැකි ප්‍රශ්න', Object.keys(progress.marked).length],
  ];

  return (
    <>
      <Heading>📈 මගේ ප්‍රගතිය</Heading>
      <Row gutter={[12, 12]}>
        {numbers.map(([title, value, prefix]) => (
          <Col key={title} xs={12} sm={8} lg={6}>
            <Card size="small"><Statistic title={title} value={value} prefix={prefix} /></Card>
          </Col>
        ))}
      </Row>

      <Heading>🗓️ පසුගිය දින 14</Heading>
      <Card>
        <div className="gk-streak">
          {lastNDays(14, today).map((date) => {
            const day = progress.days[date];
            const what = day ? `ප්‍රශ්න ${day.n || 0}` : 'ක්‍රියාකාරකම් නැත';
            return (
              <span key={date} className={day ? 'gk-active' : ''} title={`${longDate(date)}: ${what}`}>
                {Number(date.slice(8))}
              </span>
            );
          })}
        </div>
      </Card>

      <Heading>📊 අංශ අනුව කාර්ය සාධනය</Heading>
      <Card>
        {stats.sections.length === 0 && <Empty description="ප්‍රශ්න කිහිපයක් කළ පසු මෙහි ප්‍රතිඵල දිස් වේ" />}
        {stats.sections.map((s) => (
          <div key={s.key} className="gk-bar">
            <div className="gk-row gk-between">
              <span>{sectionLabel(s.key)}</span>
              <span>{s.accuracy}% ({s.right}/{s.total})</span>
            </div>
            <Progress percent={s.accuracy} showInfo={false} strokeColor="#16a34a" />
          </div>
        ))}
      </Card>

      <Heading>🎯 වැඩි අවධානය අවශ්‍ය මාතෘකා</Heading>
      <Card>
        {stats.weak.length === 0 ? (
          <Typography.Text type="secondary">
            දුර්වල මාතෘකා තවම හඳුනා ගෙන නැත. මාතෘකාවකට අවම වශයෙන් පිළිතුරු 3ක් දුන් පසු 70%ට අඩු ඒවා මෙහි පෙන්වයි.
          </Typography.Text>
        ) : (
          stats.weak.map((t) => (
            <div key={t.key} className="gk-row gk-between gk-weak">
              <span><b>{topicLabel(t.key)}</b> · {t.accuracy}%</span>
              <span>
                <Button size="small" onClick={() => navigate(`knowledge/${TOPIC_SECTION[t.key]}/${t.key}`)}>කියවන්න</Button>{' '}
                <Button
                  size="small"
                  type="primary"
                  onClick={() => {
                    start({ kind: 'topic', label: topicLabel(t.key), entries: sample(questionsIn(null, t.key), 10) });
                    navigate('knowledge/quiz');
                  }}
                >
                  පුහුණු වන්න
                </Button>
              </span>
            </div>
          ))
        )}
        {stats.wrongIds.length > 0 && (
          <Button type="link" style={{ paddingInline: 0 }} onClick={() => navigate('knowledge/revision/wrong')}>
            වැරදුණු ප්‍රශ්න {stats.wrongIds.length} නැවත බලන්න
          </Button>
        )}
      </Card>

      <Heading>🕘 මෑත ප්‍රශ්නාවලි</Heading>
      <Card>
        {stats.quizzes.length === 0 && <Empty description="තවම ප්‍රශ්නාවලි නිම කර නැත" />}
        {stats.quizzes.slice(0, 10).map((q) => (
          <div key={q.at} className="gk-row gk-between gk-weak">
            <span>{q.label}<br /><small>{longDate(q.date)}</small></span>
            <b>{q.right}/{q.total}</b>
          </div>
        ))}
      </Card>
      <Alert
        type="info"
        style={{ marginTop: 16 }}
        message={status === 'ready' ? 'මෙම ප්‍රගතිය ගිණුමේ සුරැකේ. එකම ගිණුම භාවිත කරන සියලු දෙනාටම එකම ප්‍රගතිය පෙනේ.' : 'මෙම ප්‍රගතිය මෙම උපාංගයේ පමණක් සුරැකේ.'}
      />
    </>
  );
}
