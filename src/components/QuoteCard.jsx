import { useState } from 'react';
import { Button, Card, Space, Tooltip, Typography } from 'antd';
import { HeartFilled, HeartOutlined, ReloadOutlined } from '@ant-design/icons';
import { useAppData } from '../context/AppDataContext';
import { quoteForDate, randomQuote } from '../data/quotes';

export default function QuoteCard() {
  const { data, today, toggleFavouriteQuote } = useAppData();
  const [quote, setQuote] = useState(() => quoteForDate(today));
  const isFav = data.favouriteQuotes.includes(quote.id);

  return (
    <Card
      title="Quote of the day"
      style={{ height: '100%' }}
      extra={
        <Space size={0}>
          <Tooltip title={isFav ? 'Remove from favourites' : 'Add to favourites'}>
            <Button
              type="text"
              aria-label="Favourite quote"
              icon={isFav ? <HeartFilled style={{ color: '#ef4444' }} /> : <HeartOutlined />}
              onClick={() => toggleFavouriteQuote(quote.id)}
            />
          </Tooltip>
          <Tooltip title="Another quote">
            <Button
              type="text"
              aria-label="Another quote"
              icon={<ReloadOutlined />}
              onClick={() => setQuote(randomQuote(quote.id))}
            />
          </Tooltip>
        </Space>
      }
    >
      <Typography.Paragraph className="myday-quote">“{quote.text}”</Typography.Paragraph>
      <Typography.Text type="secondary">— {quote.author}</Typography.Text>
    </Card>
  );
}
