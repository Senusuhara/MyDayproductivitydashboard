import { Space, Typography } from 'antd';
import { ClockCircleOutlined } from '@ant-design/icons';
import { useNowTick } from '../context/AppDataContext';
import { now } from '../utils/date';

export default function LiveClock() {
  useNowTick(1000);
  const t = now();
  return (
    <Space size={6}>
      <ClockCircleOutlined />
      <Typography.Text>
        {t.format('ddd D MMM · HH:mm:ss')}
        <Typography.Text type="secondary"> Colombo</Typography.Text>
      </Typography.Text>
    </Space>
  );
}
