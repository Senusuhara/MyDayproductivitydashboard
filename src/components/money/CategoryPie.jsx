import { useState } from 'react';
import { Pie, PieChart, ResponsiveContainer } from 'recharts';
import { formatLKR } from '../../utils/finance';
import { useMoney } from '../../context/MoneyContext';

// Neighbouring colours were chosen to stay apart for colour-blind readers too.
const COLORS = {
  light: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
  dark: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
};
const REST_COLOR = '#94a3b8';
const SHOWN = 5;
export const REST = 'Everything else';

/** The largest categories, and the others together, each with a colour that stays its own. */
function toSlices(list, order, colors) {
  const top = list.length > SHOWN + 1 ? list.slice(0, SHOWN) : list;
  const rest = list.slice(top.length);
  const taken = new Set();
  const slices = [...top]
    .sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category))
    .map((c) => {
      let slot = Math.max(0, order.indexOf(c.category)) % colors.length;
      while (taken.has(slot)) slot = (slot + 1) % colors.length;
      taken.add(slot);
      return { ...c, fill: colors[slot] };
    })
    .sort((a, b) => b.total - a.total);
  if (rest.length) {
    slices.push({
      category: REST,
      total: rest.reduce((sum, c) => sum + Math.round(c.total * 100), 0) / 100,
      members: rest.map((c) => c.category),
      fill: REST_COLOR,
    });
  }
  return slices;
}

/** Expenses by category as a ring. Tap a part or its name to see it in the middle. */
export default function CategoryPie({ list, isDark }) {
  const { categories } = useMoney();
  const [picked, setPicked] = useState(null);
  const slices = toSlices(list, Object.keys(categories.expense), COLORS[isDark ? 'dark' : 'light']);
  const total = slices.reduce((sum, s) => sum + Math.round(s.total * 100), 0) / 100;
  const active = slices.find((s) => s.category === picked);
  const share = (s) => {
    const percent = (s.total / total) * 100;
    return percent < 1 ? '<1%' : `${Math.round(percent)}%`;
  };
  const toggle = (name) => setPicked((now) => (now === name ? null : name));

  return (
    <div className="myday-pie">
      <div className="myday-pie-ring">
        <ResponsiveContainer width="100%" height={210}>
          <PieChart accessibilityLayer={false}>
            <Pie
              data={slices.map((s) => ({ ...s, fillOpacity: active && active !== s ? 0.3 : 1 }))}
              dataKey="total"
              nameKey="category"
              innerRadius={66}
              outerRadius={100}
              startAngle={90}
              endAngle={-270}
              paddingAngle={slices.length > 1 ? 1.5 : 0}
              cornerRadius={4}
              stroke="none"
              isAnimationActive={false}
              onClick={(s) => setPicked(s.category)}
              onMouseEnter={(s) => setPicked(s.category)}
              style={{ cursor: 'pointer' }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="myday-pie-middle" aria-live="polite">
          <small>{active ? active.category : 'Spent'}</small>
          <b>{formatLKR(active ? active.total : total)}</b>
          {active && <small>{share(active)}</small>}
        </div>
      </div>
      <div className="myday-pie-list">
        {slices.map((s) => (
          <button
            key={s.category}
            type="button"
            aria-pressed={s === active}
            className={s === active ? 'is-selected' : undefined}
            onClick={() => toggle(s.category)}
          >
            <i style={{ background: s.fill }} />
            <span>
              {s.members ? '' : `${categories.expense[s.category]?.icon || '📦'} `}
              {s.category}
              {s.members && s === active && <small>{s.members.join(', ')}</small>}
            </span>
            <b>{formatLKR(s.total)}</b>
            <em>{share(s)}</em>
          </button>
        ))}
      </div>
    </div>
  );
}
