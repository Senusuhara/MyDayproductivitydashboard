import { DeleteOutlined } from '@ant-design/icons';
import { useMoney } from '../../context/MoneyContext';
import useIsPhone from '../../hooks/useIsPhone';
import { shortDate } from '../../utils/date';
import { formatLKR, iconFor, NEEDS } from '../../utils/finance';
import SwipeRow from '../SwipeRow';

/** One transaction. Tap to edit; on phones swipe left to delete. */
export default function EntryRow({ entry, onEdit, onDelete, showDate = false, showPerson = true }) {
  const { personOf, categories } = useMoney();
  const isPhone = useIsPhone();
  const need = entry.need && entry.need !== 'necessary' ? NEEDS[entry.need].label : null;
  const meta = [entry.note && entry.category, showDate && shortDate(entry.date), showPerson && personOf(entry.person).name, need, entry.earlier && 'Before MyDay'];

  const row = (
    <button type="button" className="myday-entry" onClick={() => onEdit(entry)}>
      <span className="myday-entry-icon" aria-hidden="true">
        {iconFor(entry, categories)}
      </span>
      <span className="myday-entry-text">
        <b>{entry.note || entry.category}</b>
        <small>{meta.filter(Boolean).join(' · ')}</small>
      </span>
      <span className={`myday-entry-amount is-${entry.type}`}>
        {entry.type === 'income' ? '+' : entry.type === 'expense' ? '−' : ''}
        {formatLKR(entry.amount)}
      </span>
    </button>
  );
  if (!isPhone || !onDelete) return row;
  return (
    <SwipeRow
      right={null}
      left={{ icon: <DeleteOutlined />, label: 'Delete', className: 'is-delete', run: () => onDelete(entry) }}
    >
      {row}
    </SwipeRow>
  );
}
