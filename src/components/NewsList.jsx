import { Empty, List, Space, Tag, Typography } from 'antd';
import { fromNow } from '../utils/date';

/** Renders a list of news items; each links to the original publisher. */
export default function NewsList({ items, compact = false }) {
  if (!items?.length) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No headlines available" />;
  return (
    <List
      itemLayout={compact ? 'horizontal' : 'vertical'}
      dataSource={items}
      pagination={compact || items.length <= 10 ? false : { pageSize: 10, size: 'small', align: 'center' }}
      renderItem={(item) => (
        <List.Item
          key={item.link}
          className="myday-news-item"
          style={{ paddingInline: 8, borderRadius: 8 }}
          extra={
            !compact && item.image ? (
              <img
                src={item.image}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                style={{ width: 140, height: 90, objectFit: 'cover', borderRadius: 8 }}
              />
            ) : null
          }
        >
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
          {!compact && item.summary && (
            <Typography.Paragraph type="secondary" ellipsis={{ rows: 2 }} style={{ margin: 0 }}>
              {item.summary}
            </Typography.Paragraph>
          )}
        </List.Item>
      )}
    />
  );
}
