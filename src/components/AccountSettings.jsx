import { useState } from 'react';
import { Alert, App, Button, Card, Space, Typography } from 'antd';
import { CloudOutlined, LogoutOutlined } from '@ant-design/icons';
import { useAccount } from '../context/AccountContext';
import SyncStatus from './SyncStatus';

export default function AccountSettings() {
  const { status, email, error, switchToAccount, signOut } = useAccount();
  const { modal, message } = App.useApp();
  const [busy, setBusy] = useState(false);

  if (status === 'off') return null;

  if (status === 'local') {
    return (
      <Card title="Account">
        <Typography.Paragraph type="secondary">
          Your data is only in this browser. Sign in to keep it online and see it on all your devices.
        </Typography.Paragraph>
        <Button type="primary" icon={<CloudOutlined />} onClick={switchToAccount}>
          Sign in or create account
        </Button>
      </Card>
    );
  }

  const leave = async (options) => {
    setBusy(true);
    try {
      if (await signOut(options)) {
        window.location.reload();
        return;
      }
      modal.confirm({
        title: 'Some changes are not uploaded yet',
        content: 'If you sign out now, they are lost. Connect to the internet and wait for “Synced” first.',
        okText: 'Sign out anyway',
        okButtonProps: { danger: true },
        cancelText: 'Stay signed in',
        onOk: () => leave({ force: true }),
      });
    } catch {
      message.error('Could not sign out. Please try again.');
    }
    setBusy(false);
  };

  return (
    <Card title="Account" extra={<SyncStatus withLabel />}>
      <Typography.Paragraph>
        Signed in as <b>{email}</b>
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}
      <Space wrap>
        <Button icon={<LogoutOutlined />} loading={busy} onClick={() => leave()}>
          Sign out
        </Button>
      </Space>
    </Card>
  );
}
