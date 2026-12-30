import { DATE_FORMAT, fromKey } from './date';

export const ENTRY_TYPES = {
  expense: { label: 'Expense' },
  income: { label: 'Income' },
  saving: { label: 'House savings', short: 'To house' },
};

/** The categories to start with. `need` is what a new expense starts as; it can be changed for each one. */
const EXPENSE_CATEGORIES = {
  Groceries: { icon: '🛒', need: 'necessary' },
  Electricity: { icon: '💡', need: 'necessary' },
  Water: { icon: '💧', need: 'necessary' },
  Transport: { icon: '🚌', need: 'necessary' },
  Fuel: { icon: '⛽', need: 'necessary' },
  Medical: { icon: '💊', need: 'necessary' },
  Shopping: { icon: '🛍️', need: 'optional' },
  Household: { icon: '🧹', need: 'necessary' },
  'Personal Expenses': { icon: '👤', need: 'optional' },
  'Eating Out': { icon: '🍽️', need: 'optional' },
  'Other Expenses': { icon: '📦', need: 'optional' },
};
const INCOME_CATEGORIES = {
  Salary: { icon: '💼' },
  'Business Income': { icon: '🏪' },
  'Other Income': { icon: '💰' },
};
/** Where the money for the house is kept, e.g. a bank account. The couple adds their own. */
const SAVING_CATEGORIES = {
  'House savings': { icon: '🏡' },
};

export const NEEDS = {
  necessary: { label: 'Necessary', color: '#16a34a' },
  optional: { label: 'Optional', color: '#f59e0b' },
  unnecessary: { label: 'Unnecessary', color: '#ef4444' },
};

export const MAX_AMOUNT = 1_000_000_000;

/**
 * The starting categories with the couple's own changes: { expense, income, saving }, each
 * { [name]: { icon, need, removed } }. Removed ones are kept, so old entries still have their icon.
 */
export function mergeCategories(changes) {
  const merge = (defaults, own = {}) =>
    Object.fromEntries(
      [...new Set([...Object.keys(defaults), ...Object.keys(own).sort()])].map((name) => [
        name,
        { icon: '📦', ...defaults[name], ...own[name] },
      ]),
    );
  return {
    expense: merge(EXPENSE_CATEGORIES, changes?.expense),
    income: merge(INCOME_CATEGORIES, changes?.income),
    saving: merge(SAVING_CATEGORIES, changes?.saving),
  };
}

/** [[name, { icon, need }]] that can be picked for something new. */
export const activeCategories = (categories, type) => Object.entries(categories[type]).filter(([, c]) => !c.removed);

/** What is wrong with a new category's name, or null. */
export function checkCategoryName(name, categories, type) {
  if (!name) return 'Enter a name';
  if (/^__|__$/.test(name)) return 'Choose another name';
  const isTaken = activeCategories(categories, type).some(([key]) => key.toLowerCase() === name.toLowerCase());
  return isTaken ? `${name} is already in the list` : null;
}

export const iconFor = (entry, categories) =>
  categories[entry.type]?.[entry.category]?.icon || (entry.type === 'saving' ? '🏡' : '📦');

const NUMBER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const NUMBER_CENTS = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** 12500 → "LKR 12,500"; cents are shown only when there are some. */
export const formatLKR = (amount) => {
  const text = (Number.isInteger(amount) ? NUMBER : NUMBER_CENTS).format(Math.abs(amount));
  return `${amount < 0 ? '−' : ''}LKR ${text}`;
};

// Amounts are added as whole cents, because 0.1 + 0.2 is not 0.3 in JavaScript.
const cents = (amount) => Math.round(amount * 100);
export const sumOf = (entries) => entries.reduce((total, e) => total + cents(e.amount), 0) / 100;
const minus = (a, ...others) => (cents(a) - others.reduce((total, n) => total + cents(n), 0)) / 100;

/** Entries from the database, newest first. Anything damaged is left out rather than miscounted. */
export function readEntries(months) {
  const byId = new Map();
  Object.values(months).forEach((month) => {
    Object.values(month?.entries || {}).forEach((e) => {
      const isValid =
        e?.id && ENTRY_TYPES[e.type] && Number.isFinite(e.amount) && e.amount > 0 && /^\d{4}-\d{2}-\d{2}$/.test(e.date || '');
      if (!isValid) return;
      // Two people moving one entry to different months at once can leave two copies.
      const other = byId.get(e.id);
      if (!other || (e.updatedAt || '') > (other.updatedAt || '')) byId.set(e.id, e);
    });
  });
  return [...byId.values()].sort(
    (a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || ''),
  );
}

export const inMonth = (entries, month) => entries.filter((e) => e.date.startsWith(month));
export const previousMonth = (month) => fromKey(`${month}-01`).subtract(1, 'month').format('YYYY-MM');

/**
 * Savings from before MyDay (`earlier`) belong to the house but to no month: they did not
 * come out of that month's income, so they must not lower its balance.
 */
export const isMonthlySaving = (e) => e.type === 'saving' && !e.earlier;

/** House savings are neither an expense nor income, but they do leave the wallet. */
export function totalsOf(entries) {
  const income = sumOf(entries.filter((e) => e.type === 'income'));
  const expenses = sumOf(entries.filter((e) => e.type === 'expense'));
  const savings = sumOf(entries.filter(isMonthlySaving));
  return { income, expenses, savings, balance: minus(income, expenses, savings) };
}

/** [{ person, total, entries, categories: [{ category, total, entries }] }] of the house savings, largest first. */
export function savingsByPerson(entries) {
  const groupBy = (list, key) =>
    [...new Set(list.map((e) => e[key]))]
      .map((value) => {
        const own = list.filter((e) => e[key] === value);
        return { [key]: value, total: sumOf(own), entries: own };
      })
      .sort((a, b) => b.total - a.total);
  return groupBy(entries.filter((e) => e.type === 'saving'), 'person').map((p) => ({
    ...p,
    categories: groupBy(p.entries, 'category'),
  }));
}

/** [{ category, total, share }], largest first. `share` is a whole percentage of all expenses. */
export function expensesByCategory(entries) {
  const expenses = entries.filter((e) => e.type === 'expense');
  const all = sumOf(expenses);
  return [...new Set(expenses.map((e) => e.category))]
    .map((category) => {
      const total = sumOf(expenses.filter((e) => e.category === category));
      return { category, total, share: Math.round((total / all) * 100) };
    })
    .sort((a, b) => b.total - a.total);
}

export const expensesByNeed = (entries) =>
  Object.fromEntries(
    Object.keys(NEEDS).map((need) => [need, sumOf(entries.filter((e) => e.type === 'expense' && e.need === need))]),
  );

/**
 * The previous month to compare with. While `month` is still running only the same
 * days are taken, because half a month always looks cheap next to a full one.
 */
export function comparisonEntries(entries, month, today) {
  const previous = inMonth(entries, previousMonth(month));
  if (!today.startsWith(month)) return previous;
  const isLastDay = fromKey(today).add(1, 'day').format('YYYY-MM') !== month;
  return isLastDay ? previous : previous.filter((e) => e.date.slice(8) <= today.slice(8));
}

/** Change in whole percent, or null when there is nothing to compare with. */
export const changePercent = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null);

/** Everything the Dream House screen shows. */
export function houseProgress(house, entries, today) {
  const { cost = 0, alreadySaved = 0, monthlyTarget = 0, targetDate = null } = house || {};
  const contributions = entries.filter((e) => e.type === 'saving');
  const saved = (cents(alreadySaved) + cents(sumOf(contributions))) / 100;
  const remaining = Math.max(0, minus(cost, saved));
  const savedThisMonth = sumOf(inMonth(contributions, today.slice(0, 7)).filter(isMonthlySaving));
  const isDone = cost > 0 && remaining === 0;
  // Rounded down, so it never says 100% before the goal is really reached.
  const percent = cost > 0 ? Math.min(100, Math.floor((saved / cost) * 1000) / 10) : 0;

  let neededPerMonth = null;
  if (targetDate && remaining > 0 && targetDate > today) {
    const monthsLeft = fromKey(targetDate.slice(0, 7) + '-01').diff(fromKey(today.slice(0, 7) + '-01'), 'month');
    // This month's savings already count towards this month's share.
    neededPerMonth = Math.ceil((remaining + savedThisMonth) / (monthsLeft + 1));
  }
  const finishMonth =
    monthlyTarget > 0 && remaining > 0
      ? fromKey(today).add(Math.ceil(remaining / monthlyTarget), 'month').format(DATE_FORMAT)
      : null;

  return {
    cost,
    alreadySaved,
    monthlyTarget,
    targetDate,
    contributions,
    saved,
    remaining,
    savedThisMonth,
    leftThisMonth: Math.max(0, minus(monthlyTarget, savedThisMonth)),
    monthPercent: monthlyTarget > 0 ? Math.min(100, Math.floor((savedThisMonth / monthlyTarget) * 100)) : 0,
    percent,
    isDone,
    neededPerMonth,
    finishMonth,
  };
}

/**
 * How much of the house each amount pays for, in percent. The shares add up to exactly
 * `goal.percent`: what rounding leaves over goes to those who lost the most by it.
 */
export function houseShares(amounts, goal) {
  const whole = Math.max(goal.cost, goal.saved);
  if (!whole) return amounts.map(() => 0);
  const exact = amounts.map((amount) => (amount / whole) * 1000);
  const shares = exact.map(Math.floor);
  const left = Math.round(goal.percent * 10) - shares.reduce((total, n) => total + n, 0);
  exact
    .map((n, i) => ({ i, lost: n - shares[i] }))
    .sort((x, y) => y.lost - x.lost)
    .slice(0, Math.max(0, left))
    .forEach(({ i }) => {
      shares[i] += 1;
    });
  return shares.map((n) => n / 10);
}

/** An entry that looks like the same thing recorded twice, e.g. by both people. */
export const findDuplicate = (entries, draft) =>
  entries.find(
    (e) =>
      e.id !== draft.id &&
      e.type === draft.type &&
      e.date === draft.date &&
      e.category === draft.category &&
      cents(e.amount) === cents(draft.amount),
  );

/** Expenses that were not necessary, largest first. */
export const worthASecondLook = (entries) =>
  entries.filter((e) => e.type === 'expense' && e.need !== 'necessary').sort((a, b) => b.amount - a.amount);

const NOTICEABLE = 500; // LKR; smaller changes are not worth a suggestion

/** Up to four short tips for a month: [{ tone: 'good' | 'tip' | 'warn', icon, text }]. */
export function suggestionsFor({ entries, month, today, house, categories }) {
  const flexible = Object.keys(categories.expense).filter((c) => categories.expense[c].need !== 'necessary');
  const current = inMonth(entries, month);
  const before = comparisonEntries(entries, month, today);
  const totals = totalsOf(current);
  const byNeed = expensesByNeed(current);
  const { monthlyTarget = 0 } = house || {};
  const isRunning = today.startsWith(month);
  const tips = [];

  if (totals.expenses > totals.income && totals.income > 0) {
    tips.push({
      tone: 'warn',
      icon: '⚠️',
      text: `You spent ${formatLKR(minus(totals.expenses, totals.income))} more than you earned.`,
    });
  }
  if (byNeed.unnecessary > 0) {
    tips.push({
      tone: 'warn',
      icon: '✂️',
      text: `${formatLKR(byNeed.unnecessary)} went on things you marked unnecessary. That could go to your house instead.`,
    });
  }

  const spent = (list, category) => sumOf(list.filter((e) => e.type === 'expense' && e.category === category));
  const rises = flexible.map((category) => {
    const now = spent(current, category);
    const then = spent(before, category);
    return { category, now, then, rise: minus(now, then) };
  })
    .filter((r) => r.then > 0 && r.rise >= NOTICEABLE && r.rise / r.then >= 0.2)
    .sort((a, b) => b.rise - a.rise);
  if (rises[0]) {
    tips.push({
      tone: 'tip',
      icon: categories.expense[rises[0].category].icon,
      text: `${rises[0].category} is ${formatLKR(rises[0].rise)} higher than ${isRunning ? 'at this point last month' : 'the month before'}.`,
    });
  }

  const easiest = flexible.map((category) => ({
    category,
    total: sumOf(current.filter((e) => e.type === 'expense' && e.category === category && e.need !== 'necessary')),
  })).sort((a, b) => b.total - a.total)[0];
  if (easiest?.total >= NOTICEABLE * 4) {
    tips.push({
      tone: 'tip',
      icon: '🏡',
      text: `Spending a quarter less on ${easiest.category} would free about ${formatLKR(Math.round(easiest.total / 4))} a month for your house.`,
    });
  }

  if (monthlyTarget > 0) {
    const left = minus(monthlyTarget, totals.savings);
    if (left <= 0) tips.push({ tone: 'good', icon: '🎉', text: 'You reached your house savings target. Well done!' });
    else if (isRunning) {
      tips.push({ tone: 'tip', icon: '🎯', text: `${formatLKR(left)} more reaches this month’s house savings target.` });
    } else tips.push({ tone: 'tip', icon: '🎯', text: `House savings ended ${formatLKR(left)} below the target.` });
  }
  return tips.slice(0, 4);
}
