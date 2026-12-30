#!/usr/bin/env node
/**
 * Fetches the free RSS feeds listed in feeds.mjs and writes public/news.json.
 *
 * Why a script instead of fetching in the browser?
 * Most publishers do not send CORS headers, so browsers block direct RSS
 * requests. Fetching server-side (locally or in a free GitHub Actions run)
 * avoids that limitation legitimately, without third-party proxies or paid APIs.
 *
 * Usage: npm run fetch-news
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { XMLParser } from 'fast-xml-parser';
import { FEEDS, MAX_PER_CATEGORY, MAX_PER_FEED } from './feeds.mjs';
import { enrich } from './summaries.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, '../public/news.json');
const TIMEOUT_MS = 15000;
const ENRICH_MS = 5 * 60 * 1000;
const LIVE = 'https://mydayplan-f6393.web.app/news.json';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  cdataPropName: false,
  // Entities are decoded by `decode()` below instead of by the parser. Some large
  // feeds exceed the parser's entity-expansion safety limit otherwise.
  processEntities: false,
});

const asArray = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

const text = (v) => {
  if (v == null) return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (typeof v === 'object') return text(v['#text'] ?? '');
  return '';
};

const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&'); // last, so "&amp;lt;" stays as the text "&lt;"

const stripTags = (s) => s.replace(/<[^>]*>/g, ' ');

const clean = (html, max = 360) => {
  // Strip tags both before and after decoding: some feeds escape their HTML.
  const plain = stripTags(decode(stripTags(String(html))))
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > max ? `${plain.slice(0, max - 1).trimEnd()}…` : plain;
};

const linkOf = (item) => {
  // RSS: <link>url</link>; Atom: <link href="" rel="alternate"/>
  const links = asArray(item.link);
  for (const l of links) {
    if (typeof l === 'string') return decode(l.trim());
    if (l && l['@_href'] && (!l['@_rel'] || l['@_rel'] === 'alternate')) return decode(l['@_href']);
  }
  return decode(text(item.guid) || '');
};

const imageOf = (item) => {
  const media = asArray(item['media:content']).concat(asArray(item['media:thumbnail']));
  const m = media.find((x) => x && x['@_url']);
  if (m) return decode(m['@_url']);
  const enc = asArray(item.enclosure).find((e) => e && /^image\//.test(e['@_type'] || ''));
  return enc ? decode(enc['@_url']) : null;
};

async function fetchFeed(feed) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(feed.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MyDay-RSS-Reader/1.0 (personal dashboard; +https://github.com)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    const doc = parser.parse(xml);
    const items = doc?.rss?.channel?.item ?? doc?.['rdf:RDF']?.item ?? doc?.feed?.entry;
    const list = asArray(items)
      .slice(0, MAX_PER_FEED)
      .map((it) => {
        const published = text(it.pubDate || it.published || it.updated || it['dc:date']);
        const date = published ? new Date(published) : null;
        return {
          title: clean(text(it.title), 200),
          link: linkOf(it),
          summary: clean(text(it.description || it.summary || it['content:encoded'] || it.content || '')),
          source: feed.name,
          publishedAt: date && !Number.isNaN(date.getTime()) ? date.toISOString() : null,
          image: imageOf(it),
        };
      })
      .filter((it) => it.title && /^https?:\/\//.test(it.link));
    if (!list.length) throw new Error('No items found');
    return { ok: true, items: list };
  } catch (err) {
    return { ok: false, error: err.name === 'AbortError' ? 'Timed out' : err.message, items: [] };
  } finally {
    clearTimeout(timer);
  }
}

/** The last news file, so that stories are not read and summarised again. */
async function previousNews() {
  try {
    const res = await fetch(LIVE, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    const live = res.ok ? await res.json() : null;
    if (live?.categories) return live;
  } catch {
    // offline, or nothing published yet
  }
  return readFile(OUT, 'utf8').then(JSON.parse).catch(() => null);
}

async function main() {
  const previous = previousNews();
  const output = { generatedAt: new Date().toISOString(), categories: {} };

  await Promise.all(
    Object.entries(FEEDS).map(async ([category, feeds]) => {
      const results = await Promise.all(feeds.map(fetchFeed));
      const seen = new Set();
      const items = results
        .flatMap((r) => r.items)
        .filter((it) => (seen.has(it.link) ? false : seen.add(it.link)))
        .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''))
        .slice(0, MAX_PER_CATEGORY);
      output.categories[category] = {
        items,
        sources: feeds.map((f, i) => ({
          name: f.name,
          ok: results[i].ok,
          count: results[i].items.length,
          error: results[i].error || null,
        })),
      };
      const okCount = results.filter((r) => r.ok).length;
      console.log(`${category.padEnd(11)} ${items.length} items (${okCount}/${feeds.length} feeds ok)`);
      results.forEach((r, i) => !r.ok && console.warn(`  ! ${feeds[i].name}: ${r.error}`));
    }),
  );

  // The news is written even when the summaries fail or take too long.
  await Promise.race([
    enrich(output.categories, await previous, clean).catch((err) => console.warn(`::warning::Summaries failed: ${err.message}`)),
    new Promise((done) => setTimeout(done, ENRICH_MS)),
  ]);
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(output, null, 2));
  console.log(`Wrote ${OUT}`);
}

main()
  .then(() => process.exit(0)) // don't wait for a page that is still loading
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
