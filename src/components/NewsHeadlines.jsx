import { useState } from 'react';
import { Alert, Button, Card, Segmented, Skeleton } from 'antd';
import { useNews } from '../context/NewsContext';
import { NEWS_CATEGORIES } from '../constants';
import NewsList from './NewsList';

/** Compact "top headlines" card for the dashboard. */
export default function NewsHeadlines({ onOpen }) {
  const { news, loading, error } = useNews();
  const [cat, setCat] = useState(NEWS_CATEGORIES[0].key);
  const items = news?.categories?.[cat]?.items?.slice(0, 5);

  return (
    <Card
      title="Today's headlines"
      extra={
        <Button type="link" onClick={onOpen}>
          All news
        </Button>
      }
    >
      <Segmented
        value={cat}
        onChange={setCat}
        options={NEWS_CATEGORIES.map((c) => ({ value: c.key, label: c.label }))}
        style={{ marginBottom: 12, maxWidth: '100%', overflowX: 'auto' }}
      />
      {error && !news && <Alert type="warning" showIcon message="News unavailable" description={error} />}
      {loading && !news ? <Skeleton active /> : news && <NewsList items={items} compact />}
    </Card>
  );
}
