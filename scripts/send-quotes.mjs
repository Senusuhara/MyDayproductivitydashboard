/**
 * Sends the quote of the day, and today's general knowledge to the devices that asked for
 * it, as push notifications. Run every hour in the morning by
 * .github/workflows/morning-quote.yml, using two repository secrets:
 *
 *   FIREBASE_SERVICE_ACCOUNT  JSON key, to read which devices asked for the quote
 *   VAPID_PRIVATE_KEY         private half of the key in src/cloud/push-key.js
 *
 * Runs can start late, so each device gets it at the first run after its hour, once a
 * day. The log is public: it only ever shows counts.
 */
import { createSign } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import * as webpush from 'web-push';
import { VAPID_PUBLIC_KEY } from '../src/cloud/push-key.js';
import { factsOf } from '../src/data/knowledge/daily.js';
import { quoteForDate } from '../src/data/quotes.js';

const SITE = 'https://mydayplan-f6393.web.app/';
const LAST_HOUR = 12; // a morning quote is pointless after noon
// Any signed-in user can write their own device entry, so only real push services are contacted.
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

export const colomboNow = (date = new Date()) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
    }).formatToParts(date).map((p) => [p.type, p.value]),
  );
  return { today: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
};

const parseSubscription = (text) => {
  try {
    const subscription = JSON.parse(text);
    const url = new URL(subscription.endpoint);
    return url.protocol === 'https:' && PUSH_HOSTS.test(url.hostname) ? subscription : null;
  } catch {
    return null;
  }
};

/** Exchange the service account key for a short-lived access token. */
async function accessToken(account) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const iat = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token',
    iat,
    exp: iat + 600,
  })}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(account.private_key, 'base64url');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${signature}`,
    }),
  });
  if (!res.ok) throw new Error(`Google sign-in failed (${res.status}). Check FIREBASE_SERVICE_ACCOUNT.`);
  return (await res.json()).access_token;
}

export async function run({ api, documents, token, send, now = colomboNow() }) {
  const call = async (path, options) => {
    const res = await fetch(`${api}/${path}`, {
      ...options,
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    });
    if (!res.ok) throw new Error(`Firestore answered ${res.status}`);
    return res.json();
  };

  const count = { sent: 0, notDue: 0, removed: 0, failed: 0 };
  const rows = await call(`${documents}:runQuery`, {
    method: 'POST',
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'devices', allDescendants: true }] } }),
  });
  const quote = quoteForDate(now.today);
  const payload = JSON.stringify({ title: 'Good morning ☀️', body: `“${quote.text}” — ${quote.author}` });
  const facts = factsOf(now.today);
  const knowledgePayload = JSON.stringify({
    title: 'අද දවසේ දැනුම 📚',
    body: `${facts[0].title} තවත් කරුණු ${facts.length - 1}ක් කියවන්න.`,
    tag: 'myday-knowledge',
    page: 'knowledge/daily',
  });

  for (const { document } of rows) {
    if (!document) continue;
    const { subscription: raw, hour, lastSent, knowledge } = document.fields || {};
    const due = now.hour >= Number(hour?.integerValue ?? 7) && now.hour < LAST_HOUR;
    if (!due || lastSent?.stringValue === now.today) {
      count.notDue += 1;
      continue;
    }
    const subscription = parseSubscription(raw?.stringValue);
    try {
      if (!subscription) throw Object.assign(new Error('unusable'), { statusCode: 410 });
      await send(subscription, payload);
      // The quote decides whether the device is still there; this one is an extra.
      if (knowledge?.booleanValue) await send(subscription, knowledgePayload).catch(() => { count.failed += 1; });
      await call(`${document.name}?updateMask.fieldPaths=lastSent`, {
        method: 'PATCH',
        body: JSON.stringify({ fields: { lastSent: { stringValue: now.today } } }),
      });
      count.sent += 1;
    } catch (err) {
      if (err.statusCode === 404 || err.statusCode === 410) {
        await call(document.name, { method: 'DELETE' }); // turned off, or the app was removed
        count.removed += 1;
      } else {
        count.failed += 1;
        console.warn(`One notification failed (${err.statusCode || 'network'})`);
      }
    }
  }
  return count;
}

async function main() {
  const { FIREBASE_SERVICE_ACCOUNT, VAPID_PRIVATE_KEY } = process.env;
  if (!FIREBASE_SERVICE_ACCOUNT || !VAPID_PRIVATE_KEY) {
    console.log('Morning quote is not set up: add the two repository secrets (see README).');
    return;
  }
  let account;
  try {
    account = JSON.parse(FIREBASE_SERVICE_ACCOUNT);
  } catch {
    throw new Error('FIREBASE_SERVICE_ACCOUNT is not the full JSON file.'); // never echo its content
  }
  webpush.setVapidDetails(SITE, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY.trim());
  const count = await run({
    api: 'https://firestore.googleapis.com/v1',
    documents: `projects/${account.project_id}/databases/(default)/documents`,
    token: await accessToken(account),
    send: (subscription, payload) => webpush.sendNotification(subscription, payload, { TTL: 4 * 3600 }),
  });
  console.log(`Sent ${count.sent}, not due ${count.notDue}, removed ${count.removed}, failed ${count.failed}`);
  if (count.failed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}
