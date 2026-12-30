import { forwardRef, useEffect, useRef, useState } from 'react';
import { App, Button, Checkbox, DatePicker, Form, Input, InputNumber, Modal, Segmented, Space } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { useAppData } from '../../context/AppDataContext';
import { useMoney } from '../../context/MoneyContext';
import useIsPhone from '../../hooks/useIsPhone';
import { DATE_FORMAT, fromKey, prettyDate } from '../../utils/date';
import { uid as newId } from '../../utils/storage';
import {
  activeCategories,
  ENTRY_TYPES,
  findDuplicate,
  formatLKR,
  MAX_AMOUNT,
  NEEDS,
} from '../../utils/finance';
import CategoryDialog from './CategoryDialog';
import PersonPicker from './PersonPicker';

/** LKR input used for every amount in the Money pages. */
export const AmountInput = forwardRef(function AmountInput(props, ref) {
  return (
    <InputNumber
      ref={ref}
      size="large"
      prefix="LKR"
      controls={false}
      min={0}
      max={MAX_AMOUNT}
      precision={2}
      inputMode="decimal"
      placeholder="0"
      formatter={(v) => {
        const [whole, part] = `${v ?? ''}`.split('.');
        const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        return part === undefined || /^0*$/.test(part) ? grouped : `${grouped}.${part}`;
      }}
      parser={(v) => v.replace(/[^\d.]/g, '')}
      style={{ width: '100%' }}
      {...props}
    />
  );
});

/** Tappable choices; works as a form field. */
function Chips({ value, onChange, options, className, id }) {
  return (
    <div id={id} className={`myday-chips ${className || ''}`} role="group">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          className={value === o.value ? 'is-selected' : undefined}
          onClick={() => onChange(o.value)}
        >
          {o.icon && <span aria-hidden="true">{o.icon}</span>}
          {o.label}
        </button>
      ))}
    </div>
  );
}

const EDIT = '__edit__'; // the button after the categories

/** Add or edit an expense, income or house saving. */
export default function TransactionForm({ open, entry, type: startType, onCancel, onSubmit, onDelete }) {
  const { today } = useAppData();
  const { entries, categories, me } = useMoney();
  const { modal } = App.useApp();
  const isPhone = useIsPhone();
  const [form] = Form.useForm();
  const [type, setType] = useState(startType);
  const [editing, setEditing] = useState(false); // the categories
  const amountRef = useRef(null);
  const entryId = useRef(null);
  const date = Form.useWatch('date', form);
  const kinds = activeCategories(categories, 'saving');
  const onlySaving = useRef(null); // no need to ask while there is just one
  onlySaving.current = kinds.length === 1 ? kinds[0][0] : undefined;

  useEffect(() => {
    if (!open) return;
    entryId.current = entry?.id || newId(); // one id per opened form, so a double tap can't add it twice
    setType(startType);
    form.resetFields();
    form.setFieldsValue({
      amount: entry?.amount ?? null,
      category: entry ? entry.category : startType === 'saving' ? onlySaving.current : undefined,
      date: fromKey(entry?.date || today),
      note: entry?.note || '',
      need: entry?.need || 'necessary',
      person: entry?.person || me,
      earlier: entry?.earlier || false,
    });
  }, [open, entry, startType, today, me, form]);

  // An old entry may use a category that has been removed since.
  const options = [
    ...Object.entries(categories[type])
      .filter(([name, c]) => !c.removed || (entry?.type === type && name === entry.category))
      .map(([value, c]) => ({ value, label: value, icon: c.icon })),
    { value: EDIT, label: 'Add / remove', icon: '✏️' },
  ];

  const pickCategory = (kind, name) => {
    form.setFieldValue('category', name);
    form.validateFields(['category']).catch(() => {});
    if (kind === 'expense') form.setFieldValue('need', categories.expense[name]?.need || 'optional');
  };

  const closeCategories = () => {
    setEditing(false);
    const name = form.getFieldValue('category');
    const isGone = name && name !== entry?.category && !activeCategories(categories, type).some(([key]) => key === name);
    if (isGone) form.setFieldValue('category', undefined);
  };

  const changeType = (next) => {
    setType(next);
    form.setFieldValue('category', next === 'saving' ? onlySaving.current : undefined);
  };

  const submit = async () => {
    let values;
    try {
      values = await form.validateFields();
    } catch {
      return; // the fields show what is missing
    }
    const draft = {
      ...values,
      id: entryId.current,
      type,
      date: values.date.format(DATE_FORMAT),
    };
    const same = findDuplicate(entries, draft);
    const isUnchanged = entry && !findChange(entry, draft);
    if (!same || isUnchanged) {
      onSubmit(draft, entry);
      return;
    }
    modal.confirm({
      title: 'Is this already recorded?',
      content: `${formatLKR(same.amount)} for ${same.category} on ${prettyDate(same.date)} is already in the list${same.note ? ` (${same.note})` : ''}.`,
      okText: 'Add it anyway',
      cancelText: 'Go back',
      onOk: () => onSubmit(draft, entry),
    });
  };

  const picked = date?.format(DATE_FORMAT);
  const yesterday = fromKey(today).subtract(1, 'day').format(DATE_FORMAT);

  return (
    <Modal
      open={open}
      title={entry ? `Edit ${ENTRY_TYPES[type].label.toLowerCase()}` : 'Add'}
      onCancel={onCancel}
      forceRender
      width={480}
      style={isPhone ? { top: 12 } : undefined}
      afterOpenChange={(visible) => visible && !entry && amountRef.current?.focus()}
      footer={
        <div className="myday-form-footer">
          {entry && (
            <Button danger type="text" icon={<DeleteOutlined />} onClick={() => onDelete(entry)}>
              Delete
            </Button>
          )}
          <Button type="primary" size="large" onClick={submit}>
            {entry ? 'Save changes' : `Add ${ENTRY_TYPES[type].label.toLowerCase()}`}
          </Button>
        </div>
      }
    >
      <Segmented
        block
        value={type}
        onChange={changeType}
        options={Object.entries(ENTRY_TYPES).map(([value, t]) => ({ value, label: t.short || t.label }))}
        style={{ marginBottom: 14 }}
      />
      <Form form={form} layout="vertical" requiredMark={false} onFinish={submit} className="myday-money-form">
        <Form.Item name="person">
          <PersonPicker />
        </Form.Item>
        <Form.Item
          name="amount"
          rules={[
            { required: true, message: 'Enter the amount' },
            { type: 'number', min: 0.01, message: 'Enter more than zero' },
          ]}
        >
          <AmountInput ref={amountRef} className="myday-amount" aria-label="Amount in rupees" />
        </Form.Item>

        <Form.Item
          name="category"
          label={type === 'saving' ? 'Where is it saved?' : undefined}
          rules={[{ required: true, message: 'Pick a category' }]}
        >
          <Chips
            className="myday-chips-grid"
            options={options}
            onChange={(name) => (name === EDIT ? setEditing(true) : pickCategory(type, name))}
          />
        </Form.Item>
        {type === 'saving' && (
          <Form.Item name="earlier" valuePropName="checked" extra="Tick this for money you already had. It counts for the house, but not in this month’s balance.">
            <Checkbox>Saved before using MyDay</Checkbox>
          </Form.Item>
        )}

        {type === 'expense' && (
          <Form.Item name="need" label="Was it needed?">
            <Segmented block options={Object.entries(NEEDS).map(([value, n]) => ({ value, label: n.label }))} />
          </Form.Item>
        )}

        <Form.Item label="When">
          <Space wrap>
            <Button shape="round" type={picked === today ? 'primary' : 'default'} onClick={() => form.setFieldValue('date', fromKey(today))}>
              Today
            </Button>
            <Button
              shape="round"
              type={picked === yesterday ? 'primary' : 'default'}
              onClick={() => form.setFieldValue('date', fromKey(yesterday))}
            >
              Yesterday
            </Button>
            <Form.Item name="date" noStyle rules={[{ required: true, message: 'Pick a date' }]}>
              <DatePicker
                allowClear={false}
                inputReadOnly={isPhone}
                disabledDate={(d) => d.format(DATE_FORMAT) > today}
                format="D MMM YYYY"
                aria-label="Date"
                style={{ width: 140 }}
              />
            </Form.Item>
          </Space>
        </Form.Item>

        <Form.Item name="note" label={type === 'saving' ? 'Short note (optional)' : 'Description (optional)'} style={{ marginBottom: 4 }}>
          <Input maxLength={120} placeholder={type === 'expense' ? 'e.g. Weekly shopping' : undefined} />
        </Form.Item>
        <button type="submit" hidden aria-hidden="true" />
      </Form>
      <CategoryDialog
        open={editing}
        type={type}
        onClose={closeCategories}
        onAdded={(kind, name) => {
          if (kind !== type) return;
          pickCategory(kind, name);
          setEditing(false);
        }}
      />
    </Modal>
  );
}

/** True when an edit touches what makes two entries look the same. */
function findChange(before, after) {
  return ['type', 'amount', 'date', 'category'].some((key) => before[key] !== after[key]);
}
