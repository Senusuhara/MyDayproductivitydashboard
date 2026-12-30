import { RightOutlined } from '@ant-design/icons';
import { useMoney } from '../../context/MoneyContext';
import { formatLKR, savingsByPerson } from '../../utils/finance';

/** House savings as one total per person. Tap to see the single contributions. */
export default function HouseTotals({ entries, title, onOpen }) {
  const { personOf } = useMoney();
  const totals = savingsByPerson(entries);
  if (!totals.length) return null;
  return (
    <section>
      <div className="myday-entry-day">
        <span>{title}</span>
      </div>
      {totals.map(({ person, total }) => (
        <button key={person} type="button" className="myday-entry" onClick={onOpen}>
          <span className="myday-entry-icon" aria-hidden="true">
            {personOf(person).icon}
          </span>
          <span className="myday-entry-text">
            <b>{personOf(person).name}</b>
            <small>🏡 House savings</small>
          </span>
          <span className="myday-entry-amount is-saving">{formatLKR(total)}</span>
          <RightOutlined style={{ fontSize: 11, opacity: 0.5 }} />
        </button>
      ))}
    </section>
  );
}
