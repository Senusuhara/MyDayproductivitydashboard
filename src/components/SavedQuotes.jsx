import { useState } from 'react';
import { Button, Modal } from 'antd';
import { HeartFilled } from '@ant-design/icons';
import { useAppData } from '../context/AppDataContext';
import QUOTES from '../data/quotes';

/** "Saved" button beside a quote, listing the ones marked with a heart. Hidden while there are none. */
export default function SavedQuotes() {
  const { data, toggleFavouriteQuote } = useAppData();
  const [open, setOpen] = useState(false);
  const saved = QUOTES.filter((q) => data.favouriteQuotes.includes(q.id));
  if (!saved.length) return null;

  return (
    <>
      <Button type="text" onClick={() => setOpen(true)}>
        Saved ({saved.length})
      </Button>
      <Modal title="Saved quotes" open={open} onCancel={() => setOpen(false)} footer={null}>
        {saved.map((q) => (
          <div key={q.id} className="myday-saved-quote">
            <div>
              <i>“{q.text}”</i>
              <br />
              <small>— {q.author}</small>
            </div>
            <Button
              type="text"
              shape="circle"
              aria-label="Remove from favourites"
              icon={<HeartFilled style={{ color: '#e11d48' }} />}
              onClick={() => toggleFavouriteQuote(q.id)}
            />
          </div>
        ))}
      </Modal>
    </>
  );
}
