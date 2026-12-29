import { useSyncExternalStore } from 'react';
import { Alert, Button, Card, Space, Tag, Typography } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { getInstallPrompt, isIOS, isStandalone, promptInstall, subscribePwa } from '../utils/pwa';

export default function InstallCard() {
  const canPrompt = Boolean(useSyncExternalStore(subscribePwa, getInstallPrompt));

  if (isStandalone()) {
    return (
      <Card title="Install app" extra={<Tag color="green">Installed</Tag>}>
        <Typography.Text type="secondary">
          You are using the installed app. It also opens without an internet connection.
        </Typography.Text>
      </Card>
    );
  }

  return (
    <Card title="Install app">
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <Typography.Text type="secondary">
          Add MyDay to your Home Screen or desktop. It opens full screen and works offline.
        </Typography.Text>
        {canPrompt && (
          <Button type="primary" icon={<DownloadOutlined />} onClick={promptInstall}>
            Install MyDay
          </Button>
        )}
        {!canPrompt && isIOS() && (
          <>
            <ol style={{ margin: 0, paddingInlineStart: 20 }}>
              <li>Open this page in Safari.</li>
              <li>
                Tap <b>Share</b>, then <b>Add to Home Screen</b>.
              </li>
              <li>
                Tap <b>Add</b>, and open MyDay from its new icon.
              </li>
            </ol>
            <Alert
              type="warning"
              showIcon
              message="The installed app starts empty"
              description="iPhone keeps its data separate from Safari. If you already have tasks here, use Export JSON below, then import the file in the installed app."
            />
          </>
        )}
        {!canPrompt && !isIOS() && (
          <Typography.Text>
            Look for <b>Install</b> or <b>Add to Home screen</b> in your browser’s address bar or menu. If it isn’t
            there, open MyDay in Chrome or Edge.
          </Typography.Text>
        )}
      </Space>
    </Card>
  );
}
