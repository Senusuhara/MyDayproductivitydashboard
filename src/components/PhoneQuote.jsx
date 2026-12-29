import { useState } from 'react';
import { App, Button } from 'antd';
import { HeartFilled, HeartOutlined, ReloadOutlined, ShareAltOutlined } from '@ant-design/icons';
import { useAppData } from '../context/AppDataContext';
import { quoteForDate, randomQuote } from '../data/quotes';
import SavedQuotes from './SavedQuotes';
import shareText from '../utils/share';

/** Heart and share buttons for a quote, also used by the morning screen. */
export function QuoteActions({ quote, children }) {
  const { data, toggleFavouriteQuote } = useAppData();
  const { message } = App.useApp();
  const isFav = data.favouriteQuotes.includes(quote.id);

  const share = async () => {
    try {
      if ((await shareText(`“${quote.text}” — ${quote.author}`)) === 'copied') message.success('Quote copied');
    } catch {
      message.error('Could not share the quote');
    }
  };

  return (
    <span className="myday-quote-actions">
      <Button
        type="text"
        shape="circle"
        size="large"
        aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
        icon={isFav ? <HeartFilled className="myday-pop" /> : <HeartOutlined />}
        onClick={() => toggleFavouriteQuote(quote.id)}
      />
      <Button type="text" shape="circle" size="large" aria-label="Share quote" icon={<ShareAltOutlined />} onClick={share} />
      {children}
    </span>
  );
}

export default function PhoneQuote() {
  const { today } = useAppData();
  const [other, setOther] = useState(null); // null = today's quote
  const quote = other || quoteForDate(today);

  return (
    <section className="myday-quote-card">
      <small className="myday-quote-card-label">{other ? 'Another quote' : 'Quote of the day'}</small>
      <div key={quote.id} className="myday-quote-card-body">
        <p>{quote.text}</p>
        <footer>— {quote.author}</footer>
      </div>
      <QuoteActions quote={quote}>
        <SavedQuotes />
        <Button
          type="text"
          shape="circle"
          size="large"
          aria-label="Another quote"
          icon={<ReloadOutlined />}
          onClick={() => setOther(randomQuote(quote.id))}
        />
      </QuoteActions>
    </section>
  );
}
