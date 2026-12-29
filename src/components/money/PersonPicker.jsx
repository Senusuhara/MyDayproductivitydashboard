import { useMoney } from '../../context/MoneyContext';

/** The two people as big buttons. Works as a form field. */
export default function PersonPicker({ id, value, onChange, large = false }) {
  const { people } = useMoney();
  return (
    <div id={id} className={`myday-people${large ? ' is-large' : ''}`} role="group" aria-label="Who">
      {people.map((p) => (
        <button
          key={p.id}
          type="button"
          aria-pressed={value === p.id}
          className={value === p.id ? 'is-selected' : undefined}
          onClick={() => onChange(p.id)}
        >
          <span aria-hidden="true">{p.icon}</span>
          <b>{p.name}</b>
        </button>
      ))}
    </div>
  );
}
