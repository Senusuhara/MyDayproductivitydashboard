#!/usr/bin/env node
/**
 * Draws the PNG app icons from the same geometry as public/favicon.svg.
 * iPhone and Android need PNGs for Home Screen icons. No dependencies.
 *
 * Usage: npm run icons (only needed when the logo changes)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../public/icons');
const BRAND = [0x16, 0xa3, 0x4a];
const WHITE = [255, 255, 255];

// All distances use the logo's 64×64 coordinate system.
const segment = (x, y, [ax, ay], [bx, by]) => {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
const logoDistance = (x, y) =>
  Math.min(
    Math.abs(Math.hypot(x - 32, y - 32) - 14), // ring
    segment(x, y, [26, 32], [30.5, 36.5]), // tick
    segment(x, y, [30.5, 36.5], [39, 28]),
  ) - 2.5;
const roundedSquareDistance = (x, y, r) => {
  const qx = Math.abs(x - 32) - 32 + r;
  const qy = Math.abs(y - 32) - 32 + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

function draw(size, { rounded }) {
  const px = 64 / size;
  const coverage = (d) => Math.max(0, Math.min(1, 0.5 - d / px)); // anti-aliased edge
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let j = 0; j < size; j += 1) {
    for (let i = 0; i < size; i += 1) {
      const x = (i + 0.5) * px;
      const y = (j + 0.5) * px;
      const ink = coverage(logoDistance(x, y));
      const at = j * (size * 4 + 1) + 1 + i * 4;
      for (let c = 0; c < 3; c += 1) raw[at + c] = Math.round(BRAND[c] + (WHITE[c] - BRAND[c]) * ink);
      raw[at + 3] = rounded ? Math.round(255 * coverage(roundedSquareDistance(x, y, 14))) : 255;
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(OUT, { recursive: true });
const icons = {
  'icon-192.png': [192, { rounded: true }],
  'icon-512.png': [512, { rounded: true }],
  // Full-bleed: Android and iOS cut their own corner shape.
  'icon-maskable-512.png': [512, { rounded: false }],
  'apple-touch-icon.png': [180, { rounded: false }],
};
for (const [name, args] of Object.entries(icons)) writeFileSync(resolve(OUT, name), draw(...args));
console.log(`Wrote ${Object.keys(icons).length} icons to ${OUT}`);
