import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import isoWeek from 'dayjs/plugin/isoWeek';
import relativeTime from 'dayjs/plugin/relativeTime';
import { TIMEZONE } from '../constants';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(isoWeek);
dayjs.extend(relativeTime);

export const DATE_FORMAT = 'YYYY-MM-DD';

/** Current moment in Asia/Colombo. */
export const now = () => dayjs().tz(TIMEZONE);

/** Today's date key (YYYY-MM-DD) in Asia/Colombo. */
export const todayKey = () => now().format(DATE_FORMAT);

/** Convert any dayjs/date/string to a YYYY-MM-DD key. */
export const toKey = (value) => dayjs(value).format(DATE_FORMAT);

/** Parse a date key into a dayjs object (calendar date, no time component). */
export const fromKey = (key) => dayjs(key, DATE_FORMAT);

/** Returns an array of the last `n` date keys ending at `endKey` (inclusive), oldest first. */
export const lastNDays = (n, endKey = todayKey()) => {
  const end = fromKey(endKey);
  return Array.from({ length: n }, (_, i) => end.subtract(n - 1 - i, 'day').format(DATE_FORMAT));
};

export const prettyDate = (key) => fromKey(key).format('ddd, D MMM YYYY');
export const shortDate = (key) => fromKey(key).format('D MMM');

export const greeting = () => {
  const h = now().hour();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

export const fromNow = (iso) => (iso ? dayjs(iso).fromNow() : '—');

export default dayjs;
