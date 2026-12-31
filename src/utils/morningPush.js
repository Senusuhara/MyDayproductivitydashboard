import { VAPID_PUBLIC_KEY } from '../cloud/push-key';
import { uid } from './storage';

const KEY = 'myday:morningPush'; // { id, hour, knowledge } while turned on for this device

export const pushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export const loadMorningPush = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};

const registrationOrThrow = async () => {
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration?.active) throw new Error('Reload MyDay and try again.');
  return registration;
};

/** Ask for permission and register this device. Must be called from a tap. */
export async function enableMorningPush(hour, saveDevice) {
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error('Notifications are not allowed. Turn them on for MyDay in your device settings.');
  }
  const registration = await registrationOrThrow();
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: VAPID_PUBLIC_KEY,
  });
  const next = { id: loadMorningPush()?.id || uid(), hour };
  await saveDevice(next.id, { subscription: JSON.stringify(subscription), hour });
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export async function changeMorningHour(hour, saveDevice) {
  const next = { ...loadMorningPush(), hour };
  await saveDevice(next.id, { hour });
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

/** Whether the morning also brings today's general knowledge. */
export async function setMorningKnowledge(knowledge, saveDevice) {
  const next = { ...loadMorningPush(), knowledge };
  await saveDevice(next.id, { knowledge });
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

/** Without a subscription the push service refuses messages, so this works offline too. */
export async function disableMorningPush() {
  localStorage.removeItem(KEY);
  if (!pushSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  await subscription?.unsubscribe();
}

export async function showTestNotification(quote) {
  const registration = await registrationOrThrow();
  await registration.showNotification('Good morning ☀️', {
    body: `“${quote.text}” — ${quote.author}`,
    icon: './icons/icon-192.png',
    tag: 'myday-quote',
  });
}
