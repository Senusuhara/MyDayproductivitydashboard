import { useState } from 'react';
import { Alert, App, Button, Card, Select, Space, Switch, Typography } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { useAccount } from '../context/AccountContext';
import { useAppData } from '../context/AppDataContext';
import { quoteForDate } from '../data/quotes';
import {
  changeMorningHour,
  disableMorningPush,
  enableMorningPush,
  loadMorningPush,
  pushSupported,
  showTestNotification,
} from '../utils/morningPush';
import { isIOS, isStandalone } from '../utils/pwa';

const HOURS = [5, 6, 7, 8, 9, 10].map((h) => ({ value: h, label: `After ${h}:00 AM` }));

export default function MorningQuoteSettings() {
  const { status, saveDevice } = useAccount();
  const { today } = useAppData();
  const { message } = App.useApp();
  const [push, setPush] = useState(loadMorningPush);
  const [busy, setBusy] = useState(false);

  if (status === 'off') return null;

  let blocker = null;
  if (isIOS() && !isStandalone()) {
    blocker = 'On iPhone this works only in the installed app. Add MyDay to your Home Screen and open it from there.';
  } else if (!pushSupported()) blocker = 'This browser does not support notifications.';
  else if (status !== 'ready') blocker = 'Sign in first, so MyDay knows which device to send the quote to.';

  const attempt = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      message.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggle = (on) =>
    attempt(async () => {
      if (on) setPush(await enableMorningPush(7, saveDevice));
      else {
        await disableMorningPush();
        setPush(null);
      }
    });

  return (
    <Card
      title="Morning quote"
      extra={
        <Switch
          checked={Boolean(push)}
          loading={busy}
          disabled={Boolean(blocker) && !push}
          onChange={toggle}
          aria-label="Morning quote notification"
        />
      }
    >
      <Typography.Paragraph type="secondary">
        Get the quote of the day as a notification each morning, even when MyDay is closed. It can arrive a little
        after the hour you choose (Colombo time).
      </Typography.Paragraph>
      {blocker && !push && <Alert type="info" showIcon message={blocker} />}
      {push && (
        <Space wrap>
          <Select
            value={push.hour}
            options={HOURS}
            disabled={busy || status !== 'ready'}
            onChange={(hour) => attempt(async () => setPush(await changeMorningHour(hour, saveDevice)))}
            style={{ width: 160 }}
            aria-label="Time"
          />
          <Button icon={<BellOutlined />} onClick={() => attempt(() => showTestNotification(quoteForDate(today)))}>
            Show an example
          </Button>
        </Space>
      )}
    </Card>
  );
}
