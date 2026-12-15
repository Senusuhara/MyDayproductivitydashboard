import { useMemo, useState } from 'react';
import { Button, Card, Col, Empty, Input, Row, Segmented, Space, Typography } from 'antd';
import { HeartFilled, HeartOutlined, SearchOutlined } from '@ant-design/icons';
import { useAppData } from '../context/AppDataContext';
import QUOTES from '../data/quotes';
import QuoteCard from '../components/QuoteCard';

export default function Quotes() {
  const { data, toggleFavouriteQuote } = useAppData();
  const [view, setView] = useState('favourites');
  const [q, setQ] = useState('');

  const list = useMemo(() => {
    const base = view === 'favourites' ? QUOTES.filter((x) => data.favouriteQuotes.includes(x.id)) : QUOTES;
    const s = q.trim().toLowerCase();
    return s ? base.filter((x) => x.text.toLowerCase().includes(s) || x.author.toLowerCase().includes(s)) : base;
  }, [view, q, data.favouriteQuotes]);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <QuoteCard />
      <Card
        title="Quote library"
        extra={
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: 'favourites', label: `Favourites (${data.favouriteQuotes.length})` },
              { value: 'all', label: `All (${QUOTES.length})` },
            ]}
          />
        }
      >
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Search quotes or authors"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ maxWidth: 320, marginBottom: 16 }}
        />
        {list.length === 0 ? (
          <Empty description={view === 'favourites' ? 'Tap the heart on a quote to save it here' : 'No matches'} />
        ) : (
          <Row gutter={[16, 16]}>
            {list.map((quote) => {
              const fav = data.favouriteQuotes.includes(quote.id);
              return (
                <Col key={quote.id} xs={24} md={12} xl={8}>
                  <Card size="small" style={{ height: '100%' }}>
                    <Typography.Paragraph style={{ fontStyle: 'italic' }}>“{quote.text}”</Typography.Paragraph>
                    <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                      <Typography.Text type="secondary">— {quote.author}</Typography.Text>
                      <Button
                        type="text"
                        aria-label="Favourite"
                        icon={fav ? <HeartFilled style={{ color: '#ef4444' }} /> : <HeartOutlined />}
                        onClick={() => toggleFavouriteQuote(quote.id)}
                      />
                    </Space>
                  </Card>
                </Col>
              );
            })}
          </Row>
        )}
      </Card>
    </Space>
  );
}
