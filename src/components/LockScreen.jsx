import { useEffect, useRef, useState } from 'react';
import { Alert, App, Button, Form, Input, Typography } from 'antd';
import { LockOutlined, UnlockOutlined } from '@ant-design/icons';
import { useLock } from '../context/LockContext';
import { useAppData } from '../context/AppDataContext';
import { useAccount } from '../context/AccountContext';
import FullScreenCard from './FullScreenCard';

/** Removes every MyDay key from this browser and reloads. */
const eraseEverything = () => {
  Object.keys(localStorage)
    .filter((k) => k.startsWith('myday:'))
    .forEach((k) => localStorage.removeItem(k));
  sessionStorage.clear();
  window.location.reload();
};

export default function LockScreen() {
  const { unlock, cooldownUntil } = useLock();
  const { data } = useAppData();
  const { status, signOut } = useAccount();
  const { modal, message } = App.useApp();
  const [form] = Form.useForm();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const inputRef = useRef(null);

  const waitSecs = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!waitSecs) return undefined;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [waitSecs]);

  const onFinish = async ({ passcode }) => {
    setBusy(true);
    const result = await unlock(passcode);
    setBusy(false);
    setNow(Date.now());
    if (!result.ok) {
      setError(result.error);
      form.resetFields();
      inputRef.current?.focus();
    }
  };

  // Without signing out, erasing the passcode would open the account to anyone.
  const usesAccount = status !== 'off' && status !== 'local';
  const erase = async () => {
    try {
      if (usesAccount) await signOut({ force: true });
      eraseEverything();
    } catch {
      message.error('Could not sign out, so nothing was erased. Please try again.');
    }
  };

  const forgot = () =>
    modal.confirm({
      title: 'Forgot your passcode?',
      content: (
        <Typography.Paragraph>
          The passcode can’t be recovered because it is never stored. The only way back in is to{' '}
          <b>erase all MyDay data in this browser</b>
          {usesAccount
            ? ' and sign out. Everything synced to your account stays there, and you get it back by signing in. Changes that are not uploaded yet are lost.'
            : ': tasks, reports, favourites and settings. If you have a JSON backup, you can import it afterwards. This cannot be undone.'}
        </Typography.Paragraph>
      ),
      okText: usesAccount ? 'Erase and sign out' : 'Erase everything',
      okButtonProps: { danger: true },
      cancelText: 'Keep my data',
      onOk: erase,
    });

  return (
    <FullScreenCard>
        <Typography.Title level={3} style={{ margin: '12px 0 4px' }}>
          {data.preferences.userName ? `Welcome back, ${data.preferences.userName}` : 'MyDay is locked'}
        </Typography.Title>
        <Typography.Paragraph type="secondary">Enter your passcode to continue.</Typography.Paragraph>
        <Form form={form} onFinish={onFinish} style={{ textAlign: 'left' }}>
          <Form.Item name="passcode" rules={[{ required: true, message: 'Enter your passcode' }]}>
            <Input.Password
              ref={inputRef}
              size="large"
              prefix={<LockOutlined />}
              placeholder="Passcode"
              autoComplete="current-password"
              disabled={waitSecs > 0}
            />
          </Form.Item>
          {error && (
            <Alert
              type="error"
              showIcon
              style={{ marginBottom: 16 }}
              message={waitSecs > 0 ? `Too many wrong attempts. Try again in ${waitSecs}s.` : error}
            />
          )}
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            icon={<UnlockOutlined />}
            loading={busy}
            disabled={waitSecs > 0}
          >
            Unlock
          </Button>
        </Form>
        <Button type="link" size="small" onClick={forgot} style={{ marginTop: 12 }}>
          Forgot passcode?
        </Button>
    </FullScreenCard>
  );
}
