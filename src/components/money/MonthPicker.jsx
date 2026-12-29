import { Button } from 'antd';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { useAppData } from '../../context/AppDataContext';
import { fromKey } from '../../utils/date';

/** ‹ December 2026 › – stops at the current month. */
export default function MonthPicker({ month, onChange }) {
  const { today } = useAppData();
  const date = fromKey(`${month}-01`);
  const move = (n) => onChange(date.add(n, 'month').format('YYYY-MM'));
  return (
    <div className="myday-month">
      <Button type="text" shape="circle" aria-label="Previous month" icon={<LeftOutlined />} onClick={() => move(-1)} />
      <b>{date.format('MMMM YYYY')}</b>
      <Button
        type="text"
        shape="circle"
        aria-label="Next month"
        icon={<RightOutlined />}
        disabled={month >= today.slice(0, 7)}
        onClick={() => move(1)}
      />
    </div>
  );
}
