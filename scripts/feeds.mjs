/**
 * Free, publicly available RSS/Atom feeds used for the Daily News section.
 * Only the headline, a short summary, a picture address and a link to the publisher are stored.
 *
 * Feeds occasionally change URL or go offline – edit this list freely.
 * Each category falls back gracefully if one or more sources fail.
 */
export const FEEDS = {
  world: [
    { name: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
    { name: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
    { name: 'The Guardian – World', url: 'https://www.theguardian.com/world/rss' },
    { name: 'NPR World', url: 'https://feeds.npr.org/1004/rss.xml' },
  ],
  technology: [
    { name: 'BBC Technology', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml' },
    { name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index' },
    { name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml' },
  ],
  emerging: [
    { name: 'MIT Technology Review', url: 'https://www.technologyreview.com/feed/' },
    { name: 'IEEE Spectrum', url: 'https://spectrum.ieee.org/feeds/feed.rss' },
    { name: 'TechCrunch', url: 'https://techcrunch.com/feed/' },
  ],
  science: [
    { name: 'ScienceDaily', url: 'https://www.sciencedaily.com/rss/top/science.xml' },
    { name: 'BBC Science', url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml' },
    { name: 'NASA', url: 'https://www.nasa.gov/news-release/feed/' },
  ],
  hollywood: [
    { name: 'Variety', url: 'https://variety.com/feed/' },
    { name: 'Deadline', url: 'https://deadline.com/feed/' },
    { name: 'The Hollywood Reporter', url: 'https://www.hollywoodreporter.com/feed/' },
  ],
  bollywood: [
    { name: 'Hindustan Times – Bollywood', url: 'https://www.hindustantimes.com/feeds/rss/entertainment/bollywood/rssfeed.xml' },
    { name: 'Bollywood Hungama', url: 'https://www.bollywoodhungama.com/rss/news.xml' },
    { name: 'Times of India – Entertainment', url: 'https://timesofindia.indiatimes.com/rssfeeds/1081479906.cms' },
  ],
};

export const MAX_PER_FEED = 15;
export const MAX_PER_CATEGORY = 30;
