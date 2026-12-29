import { Space, Tooltip, Typography } from 'antd';
import { CloudOutlined, CloudSyncOutlined, DisconnectOutlined, WarningOutlined } from '@ant-design/icons';
import { useAccount } from '../context/AccountContext';

const describe = ({ sync, error }) => {
  if (error) return { icon: <WarningOutlined style={{ color: '#dc2626' }} />, label: 'Sync problem', hint: error };
  if (sync.fromCache) {
    return {
      icon: <DisconnectOutlined />,
      label: 'Offline',
      hint: 'Changes are saved on this device and upload when you are back online.',
    };
  }
  if (sync.pending) return { icon: <CloudSyncOutlined />, label: 'Saving…', hint: 'Uploading your changes.' };
  return { icon: <CloudOutlined />, label: 'Synced', hint: 'Everything is saved in your account.' };
};

export default function SyncStatus({ withLabel = false }) {
  const account = useAccount();
  if (account.status !== 'ready') return null;
  const { icon, label, hint } = describe(account);
  return (
    <Tooltip title={withLabel ? hint : `${label}. ${hint}`}>
      <Space size={6} role="status" aria-label={label}>
        {icon}
        {withLabel && <Typography.Text type="secondary">{label}</Typography.Text>}
      </Space>
    </Tooltip>
  );
}
