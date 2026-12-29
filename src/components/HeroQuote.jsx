import { useState } from 'react';
import { Button, Space, Tooltip, Typography } from 'antd';
import { HeartFilled, HeartOutlined, ReloadOutlined } from '@ant-design/icons';
import { useAppData } from '../context/AppDataContext';
import SavedQuotes from './SavedQuotes';
import { quoteForDate, randomQuote } from '../data/quotes';

/** Quote of the day inside the web banner. Phones use PhoneQuote. */
export default function HeroQuote() {
  const { data, today, toggleFavouriteQuote } = useAppData();
  const [quote, setQuote] = useState(() => quoteForDate(today));
  const isFav = data.favouriteQuotes.includes(quote.id);

  return (
    <div className="myday-hero-quote">
      <Typography.Text className="myday-hero-quote-label">Quote of the day</Typography.Text>
      <Typography.Paragraph className="myday-quote" style={{ margin: '6px 0 4px' }}>
        “{quote.text}”
      </Typography.Paragraph>
      <Space style={{ width: '100%', justifyContent: 'space-between' }}>
        <Typography.Text style={{ opacity: 0.85 }}>— {quote.author}</Typography.Text>
        <Space size={0}>
          <SavedQuotes />
          <Tooltip title={isFav ? 'Remove from favourites' : 'Add to favourites'}>
            <Button
              type="text"
              aria-label="Favourite quote"
              icon={isFav ? <HeartFilled style={{ color: '#fecdd3' }} /> : <HeartOutlined />}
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
      </Space>
    </div>
  );
}
