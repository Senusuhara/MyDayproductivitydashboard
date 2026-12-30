import { useState } from 'react';
import { Button, Card, Empty, Input, Segmented, Select, Space } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useAppData } from '../../context/AppDataContext';
import { useMoney } from '../../context/MoneyContext';
import useIsPhone from '../../hooks/useIsPhone';
import { prettyDate } from '../../utils/date';
import { formatLKR, inMonth, isMonthlySaving, sumOf } from '../../utils/finance';
import EntryRow from './EntryRow';
import HouseTotals from './HouseTotals';
import MonthPicker from './MonthPicker';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'expense', label: 'Expenses' },
  { value: 'income', label: 'Income' },
  { value: 'saving', label: 'House' },
];

/** Income and expenses of a month by day, and the house savings as one total per person. */
export default function Transactions({ month, onMonthChange, onAdd, onEdit, onDelete, onShow }) {
  const { today } = useAppData();
  const { entries, people, personOf } = useMoney();
  const isPhone = useIsPhone();
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [person, setPerson] = useState();

  const q = query.trim().toLowerCase();
  const list = inMonth(entries, month).filter(
    (e) =>
      !e.earlier && // those are in the House tab only
      (filter === 'all' || e.type === filter) &&
      (!person || e.person === person) &&
      (!q || `${e.category} ${e.note} ${personOf(e.person).name}`.toLowerCase().includes(q)),
  );
  const daily = list.filter((e) => e.type !== 'saving');
  const days = [...new Set(daily.map((e) => e.date))];

  return (
    <Card
      title={<MonthPicker month={month} onChange={onMonthChange} />}
      extra={
        !isPhone && (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => onAdd(filter === 'all' ? 'expense' : filter)}>
            Add
          </Button>
        )
      }
    >
      <Space direction="vertical" size={10} style={{ width: '100%' }}>
        <Segmented block value={filter} onChange={setFilter} options={FILTERS} />
        <div className="myday-money-filters">
          <Input allowClear prefix={<SearchOutlined />} placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
          <Select
            allowClear
            placeholder="Both of us"
            value={person}
            onChange={setPerson}
            options={people.map((p) => ({ value: p.id, label: `${p.icon} ${p.name}` }))}
          />
        </div>
      </Space>
      <HouseTotals entries={list.filter(isMonthlySaving)} title="House savings this month" onOpen={() => onShow('house')} />
      {days.map((day) => {
        const items = daily.filter((e) => e.date === day);
        const spent = sumOf(items.filter((e) => e.type === 'expense'));
        return (
          <section key={day}>
            <div className="myday-entry-day">
              <span>{day === today ? 'Today' : prettyDate(day)}</span>
              {spent > 0 && <span>{formatLKR(spent)} spent</span>}
            </div>
            {items.map((e) => (
              <EntryRow key={e.id} entry={e} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </section>
        );
      })}
      {!list.length && <Empty style={{ marginTop: 24 }} image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nothing found for this month" />}
    </Card>
  );
}
