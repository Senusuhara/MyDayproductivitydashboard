import { Alert, Badge, Button, Card, Popover, Result, Skeleton, Space, Tabs, Tooltip, Typography } from 'antd';
import { CheckCircleTwoTone, CloseCircleTwoTone, InfoCircleOutlined, ReloadOutlined } from '@ant-design/icons';
import { useNews } from '../context/NewsContext';
import { NEWS_CATEGORIES } from '../constants';
import { fromNow } from '../utils/date';
import NewsList from '../components/NewsList';

const SourcesStatus = ({ sources = [] }) => (
  <Space direction="vertical" size={4}>
    {sources.map((s) => (
      <Space key={s.name} size={6}>
        {s.ok ? <CheckCircleTwoTone twoToneColor="#16a34a" /> : <CloseCircleTwoTone twoToneColor="#ef4444" />}
        <span>
          {s.name} {s.ok ? `(${s.count})` : <Typography.Text type="danger">– {s.error}</Typography.Text>}
        </span>
      </Space>
    ))}
  </Space>
);

export default function News() {
  const { news, loading, error, refresh } = useNews();

  const header = (
    <Space wrap>
      {news?.generatedAt && (
        <Typography.Text type="secondary">Feeds collected {fromNow(news.generatedAt)}</Typography.Text>
      )}
      <Tooltip title="Reload the latest news file">
        <Button icon={<ReloadOutlined spin={loading} />} onClick={refresh} disabled={loading}>
          Refresh
        </Button>
      </Tooltip>
    </Space>
  );

  if (!news && loading) {
    return (
      <Card title="Daily news">
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }

  if (!news) {
    return (
      <Card>
        <Result
          status="warning"
          title="News could not be loaded"
          subTitle={error || 'No news is available yet.'}
          extra={
            <Button type="primary" onClick={refresh}>
              Try again
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <Card title="Daily news" extra={header}>
      {error && (
        <Alert
          type="warning"
          showIcon
          closable
          style={{ marginBottom: 16 }}
          message="Showing cached headlines"
          description={error}
        />
      )}
      <Tabs
        items={NEWS_CATEGORIES.map((c) => {
          const cat = news.categories?.[c.key];
          const failed = cat?.sources?.filter((s) => !s.ok).length || 0;
          return {
            key: c.key,
            label: (
              <Space size={6}>
                {c.label}
                <Badge count={cat?.items?.length || 0} color="#64748b" overflowCount={99} />
              </Space>
            ),
            children: (
              <>
                <Space style={{ marginBottom: 8 }}>
                  <Popover title="Sources" content={<SourcesStatus sources={cat?.sources} />}>
                    <Typography.Text type="secondary" style={{ cursor: 'help' }}>
                      <InfoCircleOutlined /> {cat?.sources?.length || 0} free RSS sources
                      {failed ? ` · ${failed} unavailable` : ''}
                    </Typography.Text>
                  </Popover>
                </Space>
                {cat?.items?.length ? (
                  <NewsList items={cat.items} />
                ) : (
                  <Result
                    status="info"
                    title="No headlines in this category right now"
                    subTitle={
                      cat
                        ? 'All sources for this category failed during the last collection. They will be retried on the next scheduled update.'
                        : 'This category is not in the news file yet. It will appear after the next news update.'
                    }
                  />
                )}
              </>
            ),
          };
        })}
      />
      <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 16 }}>
        Headlines, pictures and links come from the publishers. Summaries in simple English are written by AI from the
        publisher’s text and can contain mistakes, so open the story to check anything important.
      </Typography.Paragraph>
    </Card>
  );
}
