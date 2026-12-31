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
import { FEEDS, MAX_PER_CATEGORY } from './feeds.mjs';
import { clean, fetchFeed } from './rss.mjs';
import { enrich } from './summaries.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, '../public/news.json');
const TIMEOUT_MS = 15000;
const ENRICH_MS = 5 * 60 * 1000;
const LIVE = 'https://mydayplan-f6393.web.app/news.json';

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
