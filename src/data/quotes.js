/**
 * Locally stored, curated inspirational quotes. No external API required.
 * Each quote needs a stable `id` so favourites survive edits to this list.
 */
const QUOTES = [
  { id: 'q01', text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
  { id: 'q02', text: 'It always seems impossible until it is done.', author: 'Nelson Mandela' },
  { id: 'q03', text: 'Well done is better than well said.', author: 'Benjamin Franklin' },
  { id: 'q04', text: 'You miss 100% of the shots you don’t take.', author: 'Wayne Gretzky' },
  { id: 'q05', text: 'Action is the foundational key to all success.', author: 'Pablo Picasso' },
  { id: 'q06', text: 'Quality is not an act, it is a habit.', author: 'Aristotle' },
  { id: 'q07', text: 'Do what you can, with what you have, where you are.', author: 'Theodore Roosevelt' },
  { id: 'q08', text: 'Simplicity is the ultimate sophistication.', author: 'Leonardo da Vinci' },
  { id: 'q09', text: 'Energy and persistence conquer all things.', author: 'Benjamin Franklin' },
  { id: 'q10', text: 'Small deeds done are better than great deeds planned.', author: 'Peter Marshall' },
  { id: 'q11', text: 'Lost time is never found again.', author: 'Benjamin Franklin' },
  { id: 'q12', text: 'The way to get started is to quit talking and begin doing.', author: 'Walt Disney' },
  { id: 'q13', text: 'Focus on being productive instead of busy.', author: 'Tim Ferriss' },
  { id: 'q14', text: 'What we fear doing most is usually what we most need to do.', author: 'Tim Ferriss' },
  { id: 'q15', text: 'Either you run the day or the day runs you.', author: 'Jim Rohn' },
  { id: 'q16', text: 'Discipline is the bridge between goals and accomplishment.', author: 'Jim Rohn' },
  { id: 'q17', text: 'Great things are done by a series of small things brought together.', author: 'Vincent van Gogh' },
  { id: 'q18', text: 'It does not matter how slowly you go as long as you do not stop.', author: 'Confucius' },
  { id: 'q19', text: 'Our greatest glory is not in never falling, but in rising every time we fall.', author: 'Confucius' },
  { id: 'q20', text: 'The best time to plant a tree was 20 years ago. The second best time is now.', author: 'Chinese proverb' },
  { id: 'q21', text: 'Start where you are. Use what you have. Do what you can.', author: 'Arthur Ashe' },
  { id: 'q22', text: 'Done is better than perfect.', author: 'Sheryl Sandberg' },
  { id: 'q23', text: 'If you spend too much time thinking about a thing, you’ll never get it done.', author: 'Bruce Lee' },
  { id: 'q24', text: 'Amateurs sit and wait for inspiration, the rest of us just get up and go to work.', author: 'Stephen King' },
  { id: 'q25', text: 'You don’t have to be great to start, but you have to start to be great.', author: 'Zig Ziglar' },
  { id: 'q26', text: 'Motivation is what gets you started. Habit is what keeps you going.', author: 'Jim Ryun' },
  { id: 'q27', text: 'The future depends on what you do today.', author: 'Mahatma Gandhi' },
  { id: 'q28', text: 'Learn as if you will live forever, live like you will die tomorrow.', author: 'Mahatma Gandhi' },
  { id: 'q29', text: 'Believe you can and you’re halfway there.', author: 'Theodore Roosevelt' },
  { id: 'q30', text: 'Opportunities don’t happen. You create them.', author: 'Chris Grosser' },
  { id: 'q31', text: 'Don’t watch the clock; do what it does. Keep going.', author: 'Sam Levenson' },
  { id: 'q32', text: 'The harder I work, the luckier I get.', author: 'Samuel Goldwyn' },
  { id: 'q33', text: 'Success is the sum of small efforts, repeated day in and day out.', author: 'Robert Collier' },
  { id: 'q34', text: 'Productivity is never an accident.', author: 'Paul J. Meyer' },
  { id: 'q35', text: 'Until we can manage time, we can manage nothing else.', author: 'Peter Drucker' },
  { id: 'q36', text: 'Efficiency is doing things right; effectiveness is doing the right things.', author: 'Peter Drucker' },
  { id: 'q37', text: 'A goal without a plan is just a wish.', author: 'Antoine de Saint-Exupéry' },
  { id: 'q38', text: 'Nothing will work unless you do.', author: 'Maya Angelou' },
  { id: 'q39', text: 'Your time is limited, so don’t waste it living someone else’s life.', author: 'Steve Jobs' },
  { id: 'q40', text: 'Stay hungry, stay foolish.', author: 'Steve Jobs' },
  { id: 'q41', text: 'The only way to do great work is to love what you do.', author: 'Steve Jobs' },
  { id: 'q42', text: 'Dream big. Start small. Act now.', author: 'Robin Sharma' },
  { id: 'q43', text: 'Courage is grace under pressure.', author: 'Ernest Hemingway' },
  { id: 'q44', text: 'In the middle of difficulty lies opportunity.', author: 'Albert Einstein' },
  { id: 'q45', text: 'Life is like riding a bicycle. To keep your balance you must keep moving.', author: 'Albert Einstein' },
  { id: 'q46', text: 'He who has a why to live can bear almost any how.', author: 'Friedrich Nietzsche' },
  { id: 'q47', text: 'We are what we repeatedly do.', author: 'Will Durant' },
  { id: 'q48', text: 'Perseverance is not a long race; it is many short races one after the other.', author: 'Walter Elliot' },
  { id: 'q49', text: 'Today a reader, tomorrow a leader.', author: 'Margaret Fuller' },
  { id: 'q50', text: 'Clarity precedes success.', author: 'Robin Sharma' },
  { id: 'q51', text: 'One day or day one. You decide.', author: 'Unknown' },
  { id: 'q52', text: 'Make each day your masterpiece.', author: 'John Wooden' },
  { id: 'q53', text: 'Little by little, one travels far.', author: 'J. R. R. Tolkien' },
  { id: 'q54', text: 'Be not afraid of going slowly; be afraid only of standing still.', author: 'Chinese proverb' },
  { id: 'q55', text: 'Do one thing every day that scares you.', author: 'Eleanor Roosevelt' },
  { id: 'q56', text: 'Well begun is half done.', author: 'Aristotle' },
  { id: 'q57', text: 'Fall seven times, stand up eight.', author: 'Japanese proverb' },
  { id: 'q58', text: 'Rest when you’re weary. Refresh and renew yourself.', author: 'Ralph Marston' },
  { id: 'q59', text: 'The key is not to prioritize what’s on your schedule, but to schedule your priorities.', author: 'Stephen Covey' },
  { id: 'q60', text: 'Things which matter most must never be at the mercy of things which matter least.', author: 'Johann Wolfgang von Goethe' },
];

export default QUOTES;

export const getQuoteById = (id) => QUOTES.find((q) => q.id === id);

/** Deterministic quote for a given date key so it stays the same all day. */
export const quoteForDate = (key) => {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return QUOTES[hash % QUOTES.length];
};

export const randomQuote = (excludeId) => {
  const pool = QUOTES.filter((q) => q.id !== excludeId);
  return pool[Math.floor(Math.random() * pool.length)];
};
