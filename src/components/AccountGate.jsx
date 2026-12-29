import { useState } from 'react';
import { Alert, App, Button, Modal, Spin, Typography } from 'antd';
import { useAccount } from '../context/AccountContext';
import FullScreenCard from './FullScreenCard';
import SignInScreen from './SignInScreen';

/** Offers to copy tasks and reports saved on this device into the account. */
function MoveDeviceData() {
  const { deviceData, email, addDeviceData, skipDeviceData } = useAccount();
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);
  if (!deviceData) return null;

  const add = async () => {
    setBusy(true);
    try {
      if (await addDeviceData()) message.success('Added to your account');
      else message.info('Added. It uploads when your connection is back.');
    } catch {
      message.error('Not added. Your data is still on this device.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title="Add this device’s data to your account?"
      closable={false}
      maskClosable={false}
      keyboard={false}
      okText="Add to my account"
      cancelText="Not now"
      confirmLoading={busy}
      onOk={add}
      onCancel={skipDeviceData}
    >
      <Typography.Paragraph>
        This device has <b>{deviceData.tasks.length}</b> tasks and <b>{Object.keys(deviceData.reports).length}</b>{' '}
        daily reports that are not in <b>{email}</b> yet.
      </Typography.Paragraph>
      <Typography.Paragraph type="secondary">
        Nothing in your account is removed, and the copy on this device is kept as a backup.
      </Typography.Paragraph>
    </Modal>
  );
}

/** Shows the sign-in screen, or a loading screen, until there is data to show. */
export default function AccountGate({ children }) {
  const { status, error, signOut } = useAccount();

  if (status === 'signedOut') return <SignInScreen />;
  if (status === 'starting' || status === 'loading') {
    return (
      <FullScreenCard>
        <Typography.Title level={4} style={{ margin: '16px 0' }}>
          {error ? 'Could not load your data' : 'Loading your data…'}
        </Typography.Title>
        {error ? <Alert type="error" showIcon message={error} style={{ textAlign: 'left' }} /> : <Spin />}
        {error && (
          <Button type="primary" onClick={() => window.location.reload()} style={{ marginTop: 16 }}>
            Try again
          </Button>
        )}
        {status === 'loading' && error && (
          <Button
            type="link"
            onClick={async () => {
              await signOut({ force: true });
              window.location.reload();
            }}
          >
            Sign out
          </Button>
        )}
      </FullScreenCard>
    );
  }
  return (
    <>
      {children}
      <MoveDeviceData />
    </>
  );
}
