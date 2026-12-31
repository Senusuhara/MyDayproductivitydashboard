import { Button, Tag, Tooltip, Typography } from 'antd';
import { BookOutlined, HeartFilled, HeartOutlined, LinkOutlined, PushpinFilled, PushpinOutlined } from '@ant-design/icons';
import { useKnowledge } from '../../context/KnowledgeContext';
import { NEWS_LABELS } from '../../data/knowledge/news-labels';
import { topicLabel, VERIFIED_ON } from '../../data/knowledge/structure';
import { longDate } from '../../utils/knowledge';

/** Favourite and "revise later" buttons, the same for facts, news and questions. */
export function Flags({ id, canRevise = true }) {
  const { progress, setFlag } = useKnowledge();
  const liked = Boolean(progress.favourites[id]);
  const marked = Boolean(progress.marked[id]);
  return (
    <span className="gk-flags">
      <Tooltip title={liked ? 'ප්‍රියතම ලැයිස්තුවෙන් ඉවත් කරන්න' : 'ප්‍රියතම ලෙස සුරකින්න'}>
        <Button
          type="text"
          aria-label="ප්‍රියතම"
          aria-pressed={liked}
          icon={liked ? <HeartFilled style={{ color: '#e11d48' }} /> : <HeartOutlined />}
          onClick={() => setFlag('favourites', id, !liked)}
        />
      </Tooltip>
      {canRevise && (
        <Tooltip title={marked ? 'පුනරීක්ෂණයෙන් ඉවත් කරන්න' : 'පුනරීක්ෂණය සඳහා සලකුණු කරන්න'}>
          <Button
            type="text"
            aria-label="පුනරීක්ෂණය සඳහා සලකුණු කරන්න"
            aria-pressed={marked}
            icon={marked ? <PushpinFilled style={{ color: '#d97706' }} /> : <PushpinOutlined />}
            onClick={() => setFlag('marked', id, !marked)}
          />
        </Tooltip>
      )}
    </span>
  );
}

export function FactCard({ entry, number }) {
  return (
    <article className="gk-fact">
      <div className="gk-fact-top">
        <Tag color="green" bordered={false}>{topicLabel(entry.topic)}</Tag>
        <Flags id={entry.id} canRevise={Boolean(entry.question)} />
      </div>
      <h4>
        {number && <span className="gk-number">{number}</span>}
        {entry.title}
      </h4>
      <p>{entry.text}</p>
      {entry.changes && (
        <Tag color="orange" bordered={false}>කාලයත් සමඟ වෙනස් විය හැක · පරීක්ෂා කළේ {longDate(VERIFIED_ON)}</Tag>
      )}
    </article>
  );
}

// Without an AI review nothing is claimed beyond "the media reported this".
const STATUS = {
  confirmed: { label: 'තහවුරු කළ පුවතක්', color: 'green' },
  developing: { label: 'තවමත් වර්ධනය වෙමින් පවතී', color: 'orange' },
};

export function NewsCard({ item }) {
  return (
    <article className="gk-fact gk-news">
      <div className="gk-fact-top">
        <span>
          <Tag color="blue" bordered={false}>{NEWS_LABELS[item.category] || NEWS_LABELS.local}</Tag>
          <Tag color={STATUS[item.status]?.color} bordered={false}>{STATUS[item.status]?.label || 'මාධ්‍ය වාර්තාව'}</Tag>
        </span>
        <Flags id={item.id} canRevise={Boolean(item.question)} />
      </div>
      <h4>{item.title}</h4>
      <Typography.Text type="secondary">{longDate(item.date)}</Typography.Text>
      {item.summary && <p>{item.summary}</p>}
      {item.why && (
        <p className="gk-why">
          <BookOutlined /> <b>විභාගයට වැදගත් වන්නේ:</b> {item.why}
        </p>
      )}
      <a href={item.link} target="_blank" rel="noopener noreferrer">
        <LinkOutlined /> මූලාශ්‍රය: {item.source}
      </a>
    </article>
  );
}

export const Cards = ({ children }) => <div className="gk-cards">{children}</div>;

export const Heading = ({ children, extra }) => (
  <div className="gk-heading">
    <h3>{children}</h3>
    {extra}
  </div>
);
