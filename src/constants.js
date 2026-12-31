export const APP_NAME = 'MyDay';
export const TIMEZONE = 'Asia/Colombo';

export const STORAGE_KEY = 'myday:data';
export const NEWS_CACHE_KEY = 'myday:newsCache';
export const LOCK_KEY = 'myday:lock'; // kept apart from user data so it is never exported
export const UNLOCKED_SESSION_KEY = 'myday:unlocked';
export const ACCOUNT_CHOICE_KEY = 'myday:accountChoice'; // 'local' = use without an account
export const MONEY_PERSON_KEY = 'myday:moneyPerson'; // which of the two people uses this device
export const KNOWLEDGE_PROGRESS_KEY = 'myday:knowledge'; // learning progress when used without an account
export const KNOWLEDGE_QUIZ_KEY = 'myday:knowledgeQuiz'; // the quiz in progress
export const KNOWLEDGE_NEWS_KEY = 'myday:knowledgeNews'; // last good copy, for offline use
export const KNOWLEDGE_NOTICE_KEY = 'myday:knowledgeNotice'; // date of the last daily notice, or 'off'
export const DATA_MOVED_KEY = 'myday:dataMovedTo'; // account that already has this device's data
export const SCHEMA_VERSION = 1;

export const PRIORITIES = {
  high: { label: 'High', color: 'red', weight: 3 },
  medium: { label: 'Medium', color: 'gold', weight: 2 },
  low: { label: 'Low', color: 'green', weight: 1 },
};

export const CATEGORIES = ['Work', 'Study', 'Personal', 'Health', 'Errands', 'Other'];

export const MOODS = ['😞', '😕', '😐', '🙂', '😄'];
export const MOOD_LABELS = ['Awful', 'Not great', 'Okay', 'Good', 'Great'];

export const NEWS_CATEGORIES = [
  { key: 'world', label: 'World' },
  { key: 'technology', label: 'Technology' },
  { key: 'emerging', label: 'Emerging Tech' },
  { key: 'science', label: 'Science' },
  { key: 'hollywood', label: 'Hollywood' },
  { key: 'bollywood', label: 'Bollywood' },
];

export const BRAND_COLOR = '#16a34a'; // also in scripts/generate-icons.mjs, favicon.svg and the manifest
export const OLD_BRAND_COLORS = ['#4f46e5', '#15803d']; // earlier defaults
export const PALETTE = 'light-green'; // change together with BRAND_COLOR

export const DEFAULT_PREFERENCES = {
  userName: '',
  theme: 'light', // 'light' | 'dark' | 'system'
  primaryColor: BRAND_COLOR,
  dailyGoal: 5, // tasks to complete per day
  scoreGoal: 70, // productivity score (0-100) that counts towards a streak
  newsRefreshMins: 30,
  reviewReminderHour: 20, // 8 PM Asia/Colombo
  reviewReminders: true,
};
