import { Button, Card } from 'antd';
import { useMoney } from '../../context/MoneyContext';
import { houseShares, savingsByPerson } from '../../utils/finance';
import HouseArt from './HouseArt';

const COLORS = { a: '#15803d', b: '#4ade80', before: '#facc15' };
const RADIUS = 86;
const LENGTH = 2 * Math.PI * RADIUS;
const GAP = 4;

/** The house goal as a ring: the whole ring is the house, each colour is what one person has put in. */
export default function HouseCard({ goal, onOpen }) {
  const { personOf } = useMoney();
  const parts = savingsByPerson(goal.contributions).map(({ person, total }) => ({ key: person, ...personOf(person), total }));
  if (goal.alreadySaved > 0) parts.push({ key: 'before', icon: '🐷', name: 'Before MyDay', total: goal.alreadySaved });

  const whole = Math.max(goal.cost, goal.saved);
  const shares = houseShares(parts.map((p) => p.total), goal);
  let start = 0;
  const arcs = parts.map((p) => {
    const length = whole > 0 ? (p.total / whole) * LENGTH : 0;
    const arc = { ...p, start, length: Math.max(2, length - GAP) };
    start += length;
    return arc;
  });

  return (
    <Card
      title="Our Dream House"
      extra={
        <Button type="link" onClick={onOpen}>
          Details
        </Button>
      }
      style={{ height: '100%' }}
    >
      <div className="myday-house-goal">
        <div className="myday-house-ring">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r={RADIUS} className="is-track" />
            {goal.cost > 0 &&
              arcs.map((a) => (
                <circle
                  key={a.key}
                  cx="100"
                  cy="100"
                  r={RADIUS}
                  stroke={COLORS[a.key] || COLORS.before}
                  strokeDasharray={`${a.length} ${LENGTH}`}
                  strokeDashoffset={-a.start}
                  transform="rotate(-90 100 100)"
                />
              ))}
          </svg>
          <div>
            <HouseArt percent={goal.percent} />
            {goal.cost > 0 && <b>{goal.percent}%</b>}
          </div>
        </div>
        {goal.cost > 0 ? (
          <ul>
            {parts.map((p, i) => (
              <li key={p.key}>
                <i style={{ background: COLORS[p.key] || COLORS.before }} />
                <span>
                  {p.icon} {p.name}
                </span>
                <b>{shares[i]}%</b>
              </li>
            ))}
            {!parts.length && <li>Add your first savings to start building.</li>}
          </ul>
        ) : (
          <Button type="primary" onClick={onOpen}>
            Set our goal
          </Button>
        )}
      </div>
    </Card>
  );
}
