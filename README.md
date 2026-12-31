# MyDay

A zero-cost personal productivity dashboard: plan your day, track productivity, answer three end-of-day
questions, read daily news and see your analytics. Built with **React + Vite + Ant Design**. Data is kept in your
own free **Firebase** account and synced between devices, or only in the browser (**localStorage**) if you prefer.
No paid APIs, databases, hosting, or AI services.

## Features

| Area | What it does |
| --- | --- |
| **Dashboard** | Greeting, live Asia/Colombo clock, productivity score gauge, daily goal, streak, today's tasks, quote of the day with saved favourites, Day End status, top headlines |
| **Tasks → My tasks** | Create / edit / delete / complete. Priority, category, date, estimate, notes. Tabs for Today, Upcoming, Overdue, Completed and All. Search, filter, bulk move to another date |
| **Tasks → Day End** | Three questions, one at a time: mood, what went well, tomorrow's focus (which can become a task). Works for past days too |
| **Tasks → Progress** | Score trend, planned vs done, weekday averages (Recharts), completion by priority or category, and a coloured calendar. Tap any day for its score, answers and tasks |
| **Money** | Income, expenses and house savings of two people who share one account. Quick add, your own categories, spending pie chart, Our Dream House goal, and a monthly report with comparisons, necessary / optional / unnecessary marks and saving ideas |
| **News** | World, Technology, Emerging Tech, Science, Hollywood and Bollywood from free public RSS feeds. Refreshes periodically and is cached offline |
| **General Knowledge (සාමාන්‍ය දැනුම)** | A Sinhala exam centre: 7 facts a day, a daily quiz of 10, topic quizzes, timed mixed exams of 25 / 50 / 100, revision, current affairs with sources, important days, progress and search |
| **Account and sync** | Optional email and password sign-in. Tasks, reports, favourites and settings sync between devices and work offline |
| **Passcode lock** | Optional lock screen when the app opens in a new tab or session. Lock button in the header, auto-lock when idle, and a 30-second wait after 5 wrong tries |
| **Installable app** | Add it to an iPhone, Android or desktop Home Screen. Opens full screen, works offline, and offers an update when a new version is published |
| **Settings** | Name, light, dark or system theme, accent colour, goals, reminder hour, JSON export and import (merge or replace) |

### Productivity score
`score = Σ(weight of completed tasks) / Σ(weight of all tasks) × 100`, where High = 3, Medium = 2 and Low = 1.
A day counts towards the **streak** when its score is at or above the target set in Settings (default 70).

### History is never lost
At midnight (Asia/Colombo), and whenever the app opens, MyDay saves a permanent snapshot report for each
past day that has tasks. Past reports are never deleted. Imports **merge** by default.

### Accounts and sync (Firebase, free)
Without a Firebase project MyDay works with localStorage only. To turn on accounts:

1. Create a project at <https://console.firebase.google.com> and stay on the free **Spark** plan (no card needed).
2. **Authentication → Sign-in method:** enable **Email/Password**.
3. **Firestore Database → Create database:** choose **production mode** and a location near you. The location
   can't be changed later.
4. **Firestore Database → Rules:** paste the contents of `firestore.rules` and **Publish**.
5. **Project settings → Your apps → Web (`</>`):** register the app and copy its config into
   `src/cloud/config.js`. The config is public by design. The sign-in and the rules protect the data.
6. After creating your own account in MyDay, turn off **Authentication → Settings → User actions → Enable create
   (sign-up)** so that strangers can't use up your free quota.

Data is stored as one document per month (`users/{uid}/months/{YYYY-MM}`) plus one for settings, which keeps daily
use far below the free limits. The rules don't allow documents to be deleted. Offline changes are kept on the
device and uploaded later. Data already on a device is offered for upload after signing in, and the device copy is
kept as a backup.

To test without touching real data, install the Firebase CLI, run
`firebase emulators:start --project demo-myday`, and then `npm run dev:emulator`.

### Money for two
Both people sign in with the same account. The first time, **Money** asks for the two names, and then who uses this
device; each transaction gets that person's name, and it can be switched in the form. The data is in
`users/{uid}/money/{YYYY-MM}` and `users/{uid}/settings/money`, so the account rules already cover it. House savings
are their own transaction type: they lower the remaining balance but are never counted as an expense. Each one has a
category (e.g. a bank account), and the House tab shows totals by person and category. Savings marked **Saved before using
MyDay** count for the house but not for any month. Removing a
category only hides it; old transactions keep it. The calculations are in `src/utils/finance.js`.

### Morning quote notification (free)
`.github/workflows/morning-quote.yml` sends the quote of the day to every device that turned on **Settings →
Morning quote**. It needs two secrets under **GitHub → Settings → Secrets and variables → Actions**:

- `FIREBASE_SERVICE_ACCOUNT`: the whole JSON file from **Firebase → Project settings → Service accounts →
  Generate new private key**. It gives full access to the database, so never commit or share it.
- `VAPID_PRIVATE_KEY`: the private half of the key in `src/cloud/push-key.js`.

GitHub can start scheduled jobs late, so the quote arrives some time after the chosen hour. On iPhone it works
only in the installed app (iOS 16.4 or later).

### Passcode lock (limitations)
The site has no server of its own, so the lock runs entirely in the browser. MyDay never stores the passcode itself,
only a salted PBKDF2-SHA256 hash under `myday:lock`. This hash is never included in exports. The lock keeps
other people using the device out of the app, but it does **not** encrypt your data. Someone with the browser's
developer tools can still read the data stored in it. A forgotten passcode cannot be recovered. The only way back in is
to erase MyDay's data in that browser (which also signs you out), then sign in again or import a backup.

### Install on a phone or computer (free, no app store)
- **iPhone / iPad:** open the site in **Safari**, tap **Share → Add to Home Screen → Add**.
- **Android / desktop:** open it in Chrome or Edge and use **Settings → Install app**, or the browser's install menu.

Sign in on each device to see the same data. Without an account each device keeps its own. On iPhone the installed
app is also separate from Safari, so it starts empty: export a JSON backup in Safari, then import it in the app.

`scripts/pwa-plugin.mjs` writes `dist/sw.js` at build time from `scripts/sw-template.js`. The service worker runs
only in production builds, so test it with `npm run build` and `npm run preview`. Run `npm run icons` if the logo
changes.

## Project structure

```
.
├── .github/workflows/deploy.yml   # Free CI: fetch news → build → publish (every 3 h)
├── public/
│   ├── favicon.svg
│   ├── manifest.webmanifest       # app name, colours and icons for installing
│   ├── icons/
│   └── news.json                  # generated by `npm run fetch-news` (git-ignored)
├── public/knowledge/              # current affairs, one file per month, made by `npm run fetch-knowledge` (git-ignored)
├── scripts/
│   ├── fetch-knowledge.mjs        # Sinhala current affairs → public/knowledge/
│   ├── rss.mjs                    # reads RSS feeds, shared by both news scripts
│   ├── feeds.mjs                  # list of free RSS feeds per category (edit freely)
│   ├── fetch-news.mjs             # RSS → public/news.json
│   ├── summaries.mjs              # pictures and simple summaries for each story
│   ├── send-quotes.mjs            # morning quote notifications
│   ├── generate-icons.mjs         # draws the Home Screen icons
│   ├── pwa-plugin.mjs             # builds the offline service worker
│   └── sw-template.js
├── src/
│   ├── main.jsx                   # entry point
│   ├── ThemedApp.jsx              # ConfigProvider (light/dark theme) + AntD App + providers
│   ├── theme.js                   # AntD theme tokens
│   ├── constants.js               # priorities, categories, default preferences, storage keys
│   ├── styles.css
│   ├── cloud/                     # Firebase config, client and data layout
│   ├── store/                     # reducer + data store (localStorage or cloud)
│   ├── context/
│   │   ├── AppDataContext.jsx     # app data for the UI + midnight rollover
│   │   ├── AccountContext.jsx     # sign-in and sync state
│   │   └── NewsContext.jsx        # fetch / refresh / cache news
│   ├── hooks/
│   │   ├── useHashPage.js         # tiny hash router (no server rules needed)
│   │   └── useReviewReminder.js   # evening review notification
│   ├── components/                # AppShell, TaskTable, TaskManager, DayEnd, ProgressView, NewsList, ...
│   ├── pages/                     # Dashboard, Tasks, Money, News, Settings
│   ├── data/quotes.js             # local curated quotes
│   └── utils/                     # date (Day.js + timezone), storage, productivity, export/import
│   └── data/knowledge/            # the Sinhala fact and question bank
├── firestore.rules                # who can read and write the online data
├── index.html
├── package.json
└── vite.config.js
```

### Data model (localStorage and JSON export)

`myday:data`
```json
{
  "version": 1,
  "tasks": [{ "id": "…", "title": "…", "notes": "", "priority": "high|medium|low", "category": "Work",
              "date": "2026-12-15", "estimateMins": 30, "completed": false, "completedAt": null,
              "createdAt": "ISO", "updatedAt": "ISO" }],
  "reports": { "2026-12-15": { "date": "2026-12-15", "totalTasks": 5, "completedTasks": 4, "score": 82,
               "mood": 4, "wins": "", "challenges": "", "lessons": "", "tomorrowFocus": "",
               "autoGenerated": false, "createdAt": "ISO", "updatedAt": "ISO" } },
  "favouriteQuotes": ["q12"],
  "preferences": { "userName": "", "theme": "light", "primaryColor": "#16a34a", "dailyGoal": 5,
                   "scoreGoal": 70, "newsRefreshMins": 30, "reviewReminderHour": 20, "reviewReminders": true },
  "meta": { "createdAt": "ISO", "lastOpenedDate": "2026-12-15", "palette": "light-green" }
}
```
`myday:newsCache` holds the last news file that loaded successfully.

## Run locally

Requires Node.js 18+ (free).

```bash
npm install
npm run fetch-news   # optional: downloads today's headlines into public/news.json
npm run dev          # http://localhost:5173
```

Production build and preview:

```bash
npm run build
npm run preview
```

> If your npm points to a private registry you cannot reach, use the public one:
> `npm install --registry https://registry.npmjs.org`

## Publish free on Firebase Hosting

The site is at <https://mydayplan-f6393.web.app>, in the same free Firebase project as the data. The repository can
be private.

1. Add the `FIREBASE_SERVICE_ACCOUNT` secret (see *Morning quote notification*).
2. `.github/workflows/deploy.yml` runs on every push to `main`. It fetches the news, builds the app and publishes it.
3. It also runs **every 3 hours** to refresh the news, and you can start it from the **Actions** tab. Together with the
   morning quote this stays below the 2,000 free minutes a month of a private repository.

While the repository is public, the old GitHub Pages address is published too and shows that MyDay has moved. GitHub
Pages needs a public repository on the free plan, so that step is skipped once it is private.

## About the news (limitations)

- Browsers block most RSS feeds from other sites (no CORS headers). Instead of relying on third-party proxies,
  MyDay collects the feeds **server-side** in your free GitHub Actions run (or locally with
  `npm run fetch-news`) and publishes them as a static `news.json` next to the app.
- The app loads that file when it opens and again every *N* minutes (Settings, default 30). New headlines
  appear whenever the workflow last ran, at most about 3 hours old.
- GitHub turns off scheduled workflows in repositories with no activity for 60 days. Re-enable them from the
  Actions tab, or push a commit.
- Each story has the publisher's headline, a summary in simple English, a picture and a link to the original. The
  summaries are written by Google's Gemini from the publisher's page (`scripts/summaries.mjs`) and can contain mistakes.
  The article text itself is not stored. When a page is paid or refuses to be read, only the feed's description is used.
- Summaries need a free API key: create one at https://aistudio.google.com/apikey (no payment details) and add it to the
  repository as the Actions secret `GEMINI_API_KEY`. Without it, stories show the publisher's own description.
- If a feed fails, the News page says which source failed and the other sources still show.
- To change sources, edit `scripts/feeds.mjs`.

## About General Knowledge (limitations)

- The facts and questions in `src/data/knowledge/` are part of the app and work offline. They do **not** update themselves.
  Anything that can change, such as office holders and records, is marked with the date it was checked (`VERIFIED_ON` in
  `structure.js`). Check those entries from time to time and update that date.
- To add facts, add rows at the **end** of a topic. A row's position is its permanent id, so moving or deleting rows would
  mix up saved favourites and results.
- Current affairs come from Sinhala news feeds with each workflow run (about every 3 hours). Earlier items are kept: the
  script first copies the published history and stops the run if it cannot read it.
- With the `GEMINI_API_KEY` secret, each item also gets a short Sinhala summary, its exam importance and a practice
  question, all written by AI, so they can contain mistakes. Without it, items show only the publisher's headline and description.
- Progress is saved in the signed-in account, so everyone who shares the account shares the same progress.

## Tech (all free and open source)

React 18 · Vite · Ant Design 5 · @ant-design/icons · Recharts · Day.js (timezone `Asia/Colombo`) ·
Firebase (free Spark plan) · fast-xml-parser (build-time only) · Firebase Hosting · GitHub Actions
