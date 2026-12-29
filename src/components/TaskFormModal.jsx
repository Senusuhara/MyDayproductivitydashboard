import { useEffect, useRef } from 'react';
import { Col, DatePicker, Form, Button, Input, InputNumber, Modal, Row, Segmented, Select, Space } from 'antd';
import { CATEGORIES, PRIORITIES } from '../constants';
import useIsPhone from '../hooks/useIsPhone';
import dayjs, { DATE_FORMAT, todayKey } from '../utils/date';

/**
 * Create / edit task modal.
 * `task` = existing task to edit, or null to create. `defaultDate` pre-fills the date.
 */
export default function TaskFormModal({ open, task, defaultDate, onCancel, onSubmit }) {
  const [form] = Form.useForm();
  const titleRef = useRef(null);
  const isPhone = useIsPhone();

  useEffect(() => {
    if (!open) return;
    form.setFieldsValue({
      title: task?.title || '',
      notes: task?.notes || '',
      priority: task?.priority || 'medium',
      category: task?.category || 'Work',
      estimateMins: task?.estimateMins ?? null,
      date: dayjs(task?.date || defaultDate || todayKey(), DATE_FORMAT),
    });
  }, [open, task, defaultDate, form]);

  const priorities = Object.entries(PRIORITIES).map(([value, p]) => ({ value, label: p.label }));
  const pickDay = (days) => form.setFieldValue('date', dayjs(todayKey(), DATE_FORMAT).add(days, 'day'));

  const handleOk = async () => {
    const values = await form.validateFields();
    onSubmit({ ...values, date: values.date.format(DATE_FORMAT) });
  };

  return (
    <Modal
      open={open}
      title={task ? 'Edit task' : 'New task'}
      okText={task ? 'Save changes' : 'Add task'}
      onOk={handleOk}
      onCancel={onCancel}
      forceRender
      afterOpenChange={(visible) => visible && titleRef.current?.focus()}
    >
      <Form form={form} layout="vertical" requiredMark="optional" onFinish={handleOk}>
        <Form.Item
          name="title"
          label="Task"
          rules={[
            { required: true, whitespace: true, message: 'Please describe the task' },
            { max: 200, message: 'Keep it under 200 characters' },
          ]}
        >
          <Input ref={titleRef} placeholder="e.g. Finish the project proposal" maxLength={200} />
        </Form.Item>
        <Row gutter={12}>
          <Col span={isPhone ? 24 : 12}>
            <Form.Item name="priority" label="Priority" rules={[{ required: true }]}>
              {isPhone ? (
                <Segmented block size="large" options={priorities} />
              ) : (
                <Select options={priorities} />
              )}
            </Form.Item>
          </Col>
          {isPhone && (
            <Col span={24}>
              <Space style={{ marginBottom: 12 }}>
                <Button shape="round" onClick={() => pickDay(0)}>
                  Today
                </Button>
                <Button shape="round" onClick={() => pickDay(1)}>
                  Tomorrow
                </Button>
                <Button shape="round" onClick={() => pickDay(7)}>
                  Next week
                </Button>
              </Space>
            </Col>
          )}
          <Col span={isPhone ? 24 : 12} style={isPhone ? { order: 1 } : undefined}>
            <Form.Item name="category" label="Category">
              <Select options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="date" label="Date" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} allowClear={false} inputReadOnly={isPhone} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="estimateMins" label={isPhone ? 'Minutes' : 'Estimate (minutes)'}>
              <InputNumber min={5} max={960} step={5} style={{ width: '100%' }} placeholder="30" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="notes" label="Notes">
          <Input.TextArea rows={3} maxLength={1000} showCount placeholder="Optional details" />
        </Form.Item>
        {/* Lets Enter in a text field submit the form */}
        <button type="submit" hidden aria-hidden="true" />
      </Form>
    </Modal>
  );
}
