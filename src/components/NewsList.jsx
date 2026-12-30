import { Empty, List, Space, Tag, Typography } from 'antd';
import { fromNow } from '../utils/date';
import NewsStory from './NewsStory';

const PER_PAGE = 10;

/** News items: whole stories, or only the headlines when `compact`. */
export default function NewsList({ items, compact = false }) {
  if (!items?.length) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No headlines available" />;
  if (!compact) {
    return (
      <List
        dataSource={items}
        rowKey="link"
        split={false}
        pagination={
          items.length > PER_PAGE && { pageSize: PER_PAGE, size: 'small', align: 'center', onChange: () => window.scrollTo(0, 0) }
        }
        renderItem={(item) => <NewsStory key={item.link} item={item} />}
      />
    );
  }
  return (
    <List
      dataSource={items}
      renderItem={(item) => (
        <List.Item key={item.link} className="myday-news-item" style={{ paddingInline: 8, borderRadius: 8 }}>
          <List.Item.Meta
            title={
              <a href={item.link} target="_blank" rel="noopener noreferrer">
                {item.title}
              </a>
            }
            description={
              <Space size={6} wrap>
                <Tag bordered={false}>{item.source}</Tag>
                {item.publishedAt && <Typography.Text type="secondary">{fromNow(item.publishedAt)}</Typography.Text>}
              </Space>
            }
          />
        </List.Item>
      )}
    />
  );
}
