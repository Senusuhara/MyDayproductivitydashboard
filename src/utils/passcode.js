import { LOCK_KEY } from '../constants';

/**
 * Local passcode lock.
 *
 * The passcode itself is never stored. We keep a random salt and a
 * PBKDF2-SHA256 hash (Web Crypto, built into the browser) in localStorage.
 *
 * Limitation: this is a privacy screen for a shared device, not encryption.
 * Task data is still readable in the browser's developer tools.
 */
const ITERATIONS = 150000;

const toB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(passcode, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(passcode), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return toB64(bits);
}

/** Constant-time string comparison. */
const safeEqual = (a, b) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

export async function createLockConfig(passcode, autoLockMins = 0) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return {
    salt: toB64(salt),
    hash: await derive(passcode, salt, ITERATIONS),
    iterations: ITERATIONS,
    autoLockMins,
    createdAt: new Date().toISOString(),
  };
}

export async function verifyPasscode(passcode, config) {
  if (!config) return false;
  const hash = await derive(passcode, fromB64(config.salt), config.iterations);
  return safeEqual(hash, config.hash);
}

export const loadLockConfig = () => {
  try {
    const raw = localStorage.getItem(LOCK_KEY);
    const cfg = raw ? JSON.parse(raw) : null;
    return cfg && cfg.salt && cfg.hash ? cfg : null;
  } catch {
    return null;
  }
};

export const saveLockConfig = (cfg) => {
  if (cfg) localStorage.setItem(LOCK_KEY, JSON.stringify(cfg));
  else localStorage.removeItem(LOCK_KEY);
};

export const PASSCODE_RULES = [
  { required: true, message: 'Enter a passcode' },
  { min: 4, message: 'Use at least 4 characters' },
  { max: 64, message: 'Use at most 64 characters' },
];
