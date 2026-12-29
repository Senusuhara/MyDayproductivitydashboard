import { useState } from 'react';
import { Alert, Button, Divider, Form, Input, Segmented, Typography } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { useAccount } from '../context/AccountContext';
import { deviceDataFor } from '../utils/storage';
import FullScreenCard from './FullScreenCard';

const MIN_PASSWORD = 8;

export default function SignInScreen() {
  const { signIn, signUp, resetPassword, continueWithoutAccount, error: accountError } = useAccount();
  const [form] = Form.useForm();
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [hasDeviceData] = useState(() => Boolean(deviceDataFor()));

  const attempt = async (fn) => {
    setBusy(true);
    setNotice(null);
    try {
      await fn();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const onFinish = ({ email, password }) => attempt(() => (isNew ? signUp : signIn)(email.trim(), password));

  const forgot = async () => {
    let email;
    try {
      ({ email } = await form.validateFields(['email']));
    } catch {
      return; // the field shows what is missing
    }
    attempt(async () => {
      await resetPassword(email.trim());
      setNotice({ type: 'success', text: 'If there is an account with that email, a reset link is on its way. Check spam too.' });
    });
  };

  const shown = notice || (accountError && { type: 'error', text: accountError });

  return (
    <FullScreenCard>
      <Typography.Title level={3} style={{ margin: '12px 0 4px' }}>
        {isNew ? 'Create your account' : 'Sign in to MyDay'}
      </Typography.Title>
      <Typography.Paragraph type="secondary">Your tasks and history, on all your devices.</Typography.Paragraph>
      <Segmented
        block
        value={isNew ? 'new' : 'existing'}
        onChange={(v) => {
          setIsNew(v === 'new');
          setNotice(null);
        }}
        options={[
          { value: 'existing', label: 'Sign in' },
          { value: 'new', label: 'Create account' },
        ]}
        style={{ marginBottom: 20 }}
      />
      <Form form={form} onFinish={onFinish} style={{ textAlign: 'left' }}>
        <Form.Item
          name="email"
          validateTrigger="onBlur"
          rules={[
            { required: true, message: 'Enter your email' },
            { type: 'email', transform: (v) => v?.trim(), message: 'That email address is not valid' },
          ]}
        >
          <Input size="large" type="email" prefix={<MailOutlined />} placeholder="Email" autoComplete="username" />
        </Form.Item>
        <Form.Item
          name="password"
          rules={[
            { required: true, message: 'Enter your password' },
            ...(isNew ? [{ min: MIN_PASSWORD, message: `Use at least ${MIN_PASSWORD} characters` }] : []),
          ]}
        >
          <Input.Password
            size="large"
            prefix={<LockOutlined />}
            placeholder="Password"
            autoComplete={isNew ? 'new-password' : 'current-password'}
          />
        </Form.Item>
        {shown && <Alert type={shown.type} showIcon message={shown.text} style={{ marginBottom: 16 }} />}
        <Button type="primary" htmlType="submit" size="large" block loading={busy}>
          {isNew ? 'Create account' : 'Sign in'}
        </Button>
      </Form>
      {!isNew && (
        <Button type="link" size="small" onClick={forgot} disabled={busy} style={{ marginTop: 12 }}>
          Forgot password?
        </Button>
      )}
      {hasDeviceData && (
        <Alert
          type="info"
          style={{ marginTop: 16, textAlign: 'left' }}
          message="The tasks and reports already on this device are safe. You can add them to your account after signing in."
        />
      )}
      <Divider style={{ margin: '16px 0' }} />
      <Button type="text" onClick={continueWithoutAccount}>
        Continue without an account
      </Button>
    </FullScreenCard>
  );
}
