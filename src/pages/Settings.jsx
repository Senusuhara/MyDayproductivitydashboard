import { useEffect, useState } from 'react';
import {
  App,
  Button,
  Card,
  Col,
  ColorPicker,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Radio,
  Row,
  Space,
  Switch,
  Typography,
  Upload,
} from 'antd';
import { DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import { useAppData } from '../context/AppDataContext';
import { exportToFile, readImportFile } from '../utils/exportImport';
import { clearNewsCache } from '../utils/storage';
import { useAccount } from '../context/AccountContext';
import AccountSettings from '../components/AccountSettings';
import InstallCard from '../components/InstallCard';
import MorningQuoteSettings from '../components/MorningQuoteSettings';
import PasscodeSettings from '../components/PasscodeSettings';

export default function Settings() {
  const { data, setPreferences, replaceAll, mergeAll } = useAppData();
  const { message, notification } = App.useApp();
  const isCloud = useAccount().status === 'ready';
  const [form] = Form.useForm();
  const [pending, setPending] = useState(null);

  useEffect(() => {
    form.setFieldsValue(data.preferences);
  }, [data.preferences, form]);

  const onValuesChange = (changed) => {
    const next = { ...changed };
    if (next.primaryColor && typeof next.primaryColor !== 'string') {
      next.primaryColor = next.primaryColor.toHexString();
    }
    setPreferences(next);
  };

  const beforeUpload = async (file) => {
    try {
      const imported = await readImportFile(file);
      setPending(imported);
    } catch (err) {
      notification.error({ message: 'Import failed', description: err.message });
    }
    return false; // prevent AntD from uploading anywhere
  };

  const applyImport = (mode) => {
    if (mode === 'merge') mergeAll(pending);
    else replaceAll(pending);
    notification.success({
      message: 'Import complete',
      description: `${pending.tasks.length} tasks and ${Object.keys(pending.reports).length} reports ${
        mode === 'merge' ? 'merged' : 'restored'
      }.`,
    });
    setPending(null);
  };

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={14}>
        <Card title="Preferences">
          <Form form={form} layout="vertical" onValuesChange={onValuesChange} initialValues={data.preferences}>
            <Form.Item name="userName" label="Your name (used in the greeting)">
              <Input maxLength={40} placeholder="e.g. Alex" />
            </Form.Item>
            <Row gutter={12}>
              <Col xs={24} sm={14}>
                <Form.Item name="theme" label="Theme">
                  <Radio.Group
                    optionType="button"
                    options={[
                      { value: 'light', label: 'Light' },
                      { value: 'dark', label: 'Dark' },
                      { value: 'system', label: 'System' },
                    ]}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} sm={10}>
                <Form.Item name="primaryColor" label="Accent colour">
                  <ColorPicker
                    presets={[
                      { label: 'Suggested', colors: ['#16a34a', '#0f766e', '#4d7c0f', '#0369a1', '#4f46e5', '#be185d'] },
                    ]}
                  />
                </Form.Item>
              </Col>
              <Col xs={12} sm={8}>
                <Form.Item name="dailyGoal" label="Daily task goal">
                  <InputNumber min={1} max={50} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={12} sm={8}>
                <Form.Item name="scoreGoal" label="Streak score target">
                  <InputNumber min={10} max={100} step={5} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={12} sm={8}>
                <Form.Item name="newsRefreshMins" label="News refresh (min)">
                  <InputNumber min={10} max={240} step={5} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={12} sm={8}>
                <Form.Item name="reviewReminders" label="Review reminder" valuePropName="checked">
                  <Switch />
                </Form.Item>
              </Col>
              <Col xs={12} sm={8}>
                <Form.Item name="reviewReminderHour" label="Remind at (hour, Colombo)">
                  <InputNumber min={12} max={23} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>
          </Form>
          <Typography.Text type="secondary">Changes are saved automatically.</Typography.Text>
        </Card>
      </Col>
      <Col xs={24} lg={10}>
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <AccountSettings />
        <MorningQuoteSettings />
        <InstallCard />
        <PasscodeSettings />
        <Card title="Backup & restore">
          <Typography.Paragraph type="secondary">
            {isCloud
              ? 'Your data is kept in your account. A JSON export now and then gives you a second copy of your own.'
              : 'Everything is stored in this browser’s localStorage. Export a JSON backup regularly, and import it on another device or browser.'}
          </Typography.Paragraph>
          <Space wrap>
            <Button type="primary" icon={<DownloadOutlined />} onClick={() => exportToFile(data)}>
              Export JSON
            </Button>
            <Upload accept="application/json,.json" showUploadList={false} beforeUpload={beforeUpload}>
              <Button icon={<UploadOutlined />}>Import JSON</Button>
            </Upload>
          </Space>
          <Divider />
          <Typography.Paragraph type="secondary">News headlines are cached locally for offline use.</Typography.Paragraph>
          <Button
            onClick={() => {
              clearNewsCache();
              message.success('News cache cleared');
            }}
          >
            Clear news cache
          </Button>
        </Card>
        </Space>
      </Col>

      <Modal
        open={Boolean(pending)}
        title="Import backup"
        onCancel={() => setPending(null)}
        footer={[
          <Button key="cancel" onClick={() => setPending(null)}>
            Cancel
          </Button>,
          <Button key="replace" danger onClick={() => applyImport('replace')}>
            Replace all data
          </Button>,
          <Button key="merge" type="primary" onClick={() => applyImport('merge')}>
            Merge (recommended)
          </Button>,
        ]}
      >
        {pending && (
          <Typography.Paragraph>
            The file contains <b>{pending.tasks.length}</b> tasks and <b>{Object.keys(pending.reports).length}</b>{' '}
            daily reports. <b>Merge</b> keeps everything you have and adds or updates items from the file.{' '}
            <b>Replace</b> discards your current data {isCloud ? 'in your account, on every device' : 'in this browser'}.
          </Typography.Paragraph>
        )}
      </Modal>
    </Row>
  );
}
