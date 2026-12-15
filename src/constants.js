export const APP_NAME = 'MyDay';
export const TIMEZONE = 'Asia/Colombo';

export const STORAGE_KEY = 'myday:data';
export const NEWS_CACHE_KEY = 'myday:newsCache';
export const LOCK_KEY = 'myday:lock'; // kept apart from user data so it is never exported
export const UNLOCKED_SESSION_KEY = 'myday:unlocked';
export const SCHEMA_VERSION = 1;

export const PRIORITIES = {
  high: { label: 'High', color: 'red', weight: 3 },
  medium: { label: 'Medium', color: 'gold', weight: 2 },
  low: { label: 'Low', color: 'green', weight: 1 },
};

export const CATEGORIES = ['Work', 'Study', 'Personal', 'Health', 'Errands', 'Other'];

export const MOODS = ['😞', '😕', '😐', '🙂', '😄'];

export const NEWS_CATEGORIES = [
  { key: 'world', label: 'World' },
  { key: 'technology', label: 'Technology' },
  { key: 'emerging', label: 'Emerging Tech' },
  { key: 'science', label: 'Science' },
  { key: 'hollywood', label: 'Hollywood' },
  { key: 'bollywood', label: 'Bollywood' },
];

export const DEFAULT_PREFERENCES = {
  userName: '',
  theme: 'light', // 'light' | 'dark' | 'system'
  primaryColor: '#4f46e5',
  dailyGoal: 5, // tasks to complete per day
  scoreGoal: 70, // productivity score (0-100) that counts towards a streak
  newsRefreshMins: 30,
  reviewReminderHour: 20, // 8 PM Asia/Colombo
  reviewReminders: true,
};
