import { useState } from 'react';
import { Typography } from 'antd';
import { ExportOutlined } from '@ant-design/icons';
import { fromNow } from '../utils/date';

/** One story: headline, summary, picture, and the link to the publisher. */
export default function NewsStory({ item }) {
  const [hasImage, setHasImage] = useState(Boolean(item.image));
  return (
    <article className={`myday-story ${hasImage ? '' : 'has-no-image'}`}>
      <h3>{item.title}</h3>
      <div className="myday-story-text">
        <Typography.Text type="secondary">
          {[item.source, item.publishedAt && fromNow(item.publishedAt)].filter(Boolean).join(' · ')}
        </Typography.Text>
        {(item.brief || item.summary) && <p>{item.brief || item.summary}</p>}
        {item.partial && (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            From the publisher’s short preview; the full story was not open to read.
          </Typography.Text>
        )}
      </div>
      {hasImage && (
        <img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setHasImage(false)} />
      )}
      <a href={item.link} target="_blank" rel="noopener noreferrer" aria-label={`Read more: ${item.title}, ${item.source}`}>
        Read more at {item.source} <ExportOutlined />
      </a>
    </article>
  );
}
