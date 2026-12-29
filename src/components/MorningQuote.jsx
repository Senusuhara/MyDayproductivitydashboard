import { useState } from 'react';
import { Button } from 'antd';
import { useAppData } from '../context/AppDataContext';
import { quoteForDate } from '../data/quotes';
import { now, prettyDate } from '../utils/date';
import { QuoteActions } from './PhoneQuote';

const SEEN_KEY = 'myday:morningSeen';
const isMorning = () => {
  const h = now().hour();
  return h >= 4 && h < 12;
};

/** Full-screen quote the first time MyDay is opened each morning (phones). */
export default function MorningQuote() {
  const { data, today } = useAppData();
  const [seen, setSeen] = useState(() => localStorage.getItem(SEEN_KEY));
  if (seen === today || !isMorning()) return null;

  const quote = quoteForDate(today);
  const { userName } = data.preferences;
  const planned = data.tasks.filter((t) => t.date === today && !t.completed).length;
  const start = () => {
    localStorage.setItem(SEEN_KEY, today);
    setSeen(today);
  };

  return (
    <div className="myday-morning" role="dialog" aria-modal="true" aria-label="Quote of the day">
      <div className="myday-morning-sun">☀️</div>
      <h2>Good morning{userName ? `, ${userName}` : ''}</h2>
      <span>{prettyDate(today)}</span>
      <blockquote>“{quote.text}”</blockquote>
      <cite>— {quote.author}</cite>
      <QuoteActions quote={quote} />
      <Button size="large" block autoFocus onClick={start}>
        {planned ? `Start my day · ${planned} task${planned > 1 ? 's' : ''}` : 'Start my day'}
      </Button>
    </div>
  );
}
