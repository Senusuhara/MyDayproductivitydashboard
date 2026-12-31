import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );

/**
 * Vite plugin: after a build, writes dist/sw.js with the list of built files.
 * The version is a hash of their contents, so a news-only rebuild produces an
 * identical worker and does not prompt anyone to update.
 */
export default function pwaPlugin() {
  let outDir;
  return {
    name: 'myday-pwa',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const template = readFileSync(new URL('./sw-template.js', import.meta.url), 'utf8');
      const files = walk(outDir)
        .map((f) => relative(outDir, f).replaceAll('\\', '/'))
        .filter((f) => f !== 'news.json' && f !== 'sw.js' && !f.startsWith('knowledge/'))
        .sort();
      const hash = createHash('sha256').update(template);
      files.forEach((f) => hash.update(f).update(readFileSync(join(outDir, f))));
      const version = hash.digest('hex').slice(0, 12);
      writeFileSync(
        join(outDir, 'sw.js'),
        template.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files, null, 2)),
      );
      console.log(`service worker ${version}: ${files.length} files available offline`);
    },
  };
}
