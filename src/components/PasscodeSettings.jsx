import { useState } from 'react';
import { App, Button, Card, Form, Input, Select, Space, Tag, Typography } from 'antd';
import { LockOutlined } from '@ant-design/icons';
import { useLock } from '../context/LockContext';
import { PASSCODE_RULES } from '../utils/passcode';

const confirmRule = ({ getFieldValue }) => ({
  validator: (_, value) =>
    !value || getFieldValue('passcode') === value
      ? Promise.resolve()
      : Promise.reject(new Error('The passcodes do not match')),
});

const AUTO_LOCK_OPTIONS = [
  { value: 0, label: 'Never' },
  { value: 5, label: 'After 5 minutes idle' },
  { value: 15, label: 'After 15 minutes idle' },
  { value: 30, label: 'After 30 minutes idle' },
  { value: 60, label: 'After 1 hour idle' },
];

export default function PasscodeSettings() {
  const { hasPasscode, autoLockMins, setPasscode, removePasscode, setAutoLock, verify, lock } = useLock();
  const { message } = App.useApp();
  const [mode, setMode] = useState(null); // 'set' | 'change' | 'remove'
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm();

  const close = () => {
    setMode(null);
    form.resetFields();
  };

  const onFinish = async (values) => {
    setBusy(true);
    try {
      if (mode !== 'set' && !(await verify(values.current))) {
        form.setFields([{ name: 'current', errors: ['Current passcode is wrong'] }]);
        return;
      }
      if (mode === 'remove') {
        removePasscode();
        message.success('Passcode removed. MyDay opens without a lock now.');
      } else {
        await setPasscode(values.passcode);
        message.success(mode === 'set' ? 'Passcode set. MyDay will ask for it when opened.' : 'Passcode changed');
      }
      close();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title="Passcode lock"
      extra={hasPasscode ? <Tag color="green">On</Tag> : <Tag>Off</Tag>}
    >
      <Typography.Paragraph type="secondary">
        Ask for a passcode whenever MyDay is opened in a new tab or browser session. The passcode is never stored, only
        a salted hash of it. This keeps other people using this device out, but it does not encrypt your data.
      </Typography.Paragraph>

      {!mode && (
        <Space wrap>
          {hasPasscode ? (
            <>
              <Button icon={<LockOutlined />} onClick={lock}>
                Lock now
              </Button>
              <Button onClick={() => setMode('change')}>Change passcode</Button>
              <Button danger onClick={() => setMode('remove')}>
                Remove passcode
              </Button>
            </>
          ) : (
            <Button type="primary" icon={<LockOutlined />} onClick={() => setMode('set')}>
              Set a passcode
            </Button>
          )}
        </Space>
      )}

      {mode && (
        <Form form={form} layout="vertical" onFinish={onFinish} requiredMark={false}>
          {mode !== 'set' && (
            <Form.Item name="current" label="Current passcode" rules={[{ required: true, message: 'Enter it' }]}>
              <Input.Password autoComplete="current-password" autoFocus />
            </Form.Item>
          )}
          {mode !== 'remove' && (
            <>
              <Form.Item name="passcode" label="New passcode" rules={PASSCODE_RULES}>
                <Input.Password autoComplete="new-password" autoFocus={mode === 'set'} />
              </Form.Item>
              <Form.Item
                name="confirm"
                label="Confirm new passcode"
                dependencies={['passcode']}
                rules={[{ required: true, message: 'Repeat the passcode' }, confirmRule]}
              >
                <Input.Password autoComplete="new-password" />
              </Form.Item>
              {mode === 'set' && (
                <Typography.Paragraph type="warning" style={{ fontSize: 12 }}>
                  If you forget it, the only way back in is to erase all MyDay data in this browser. Export a JSON
                  backup first.
                </Typography.Paragraph>
              )}
            </>
          )}
          <Space>
            <Button type="primary" htmlType="submit" loading={busy} danger={mode === 'remove'}>
              {mode === 'set' ? 'Set passcode' : mode === 'change' ? 'Change passcode' : 'Remove passcode'}
            </Button>
            <Button onClick={close}>Cancel</Button>
          </Space>
        </Form>
      )}

      {hasPasscode && !mode && (
        <div style={{ marginTop: 16 }}>
          <Typography.Text>Auto-lock</Typography.Text>
          <Select
            value={autoLockMins}
            onChange={setAutoLock}
            options={AUTO_LOCK_OPTIONS}
            style={{ width: '100%', marginTop: 6 }}
          />
        </div>
      )}
    </Card>
  );
}
