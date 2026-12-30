import { useEffect, useState } from 'react';
import { App, Button, Input, Modal, Segmented, Typography } from 'antd';
import { CloseOutlined, PlusOutlined, UndoOutlined } from '@ant-design/icons';
import { useMoney } from '../../context/MoneyContext';
import { activeCategories, checkCategoryName, NEEDS } from '../../utils/finance';

const ICONS = [
  '🏦', '🐷', '💎', '🪙',
  '🏷️', '🎓', '👶', '🐶', '🎁', '✈️', '📱', '🌐', '💇', '👗', '🏋️', '🎬',
  '☕', '🍰', '🏥', '🚗', '🏠', '🔧', '🛡️', '🙏', '🌱', '📚', '💳', '💵',
];

const firstIcon = (type) => (type === 'saving' ? '🏦' : '🏷️');

/** Add and remove expense, income or house savings categories. */
export default function CategoryDialog({ open, type: startType = 'expense', onClose, onAdded }) {
  const { categories, entries, saveSettings } = useMoney();
  const { message } = App.useApp();
  const [type, setType] = useState(startType);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState(firstIcon(startType));
  const [need, setNeed] = useState('optional');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setType(startType);
    setName('');
    setIcon(firstIcon(startType));
    setNeed('optional');
    setError(null);
  }, [open, startType]);

  const all = Object.entries(categories[type]);
  const active = activeCategories(categories, type);
  const removed = all.filter(([, c]) => c.removed);
  const change = (key, values) => saveSettings({ categories: { [type]: { [key]: values } } });

  const add = () => {
    const clean = name.trim().replace(/\s+/g, ' ');
    const problem = checkCategoryName(clean, categories, type);
    if (problem) {
      setError(problem);
      return;
    }
    // Adding a removed one again brings it back, together with its old transactions.
    const existing = removed.find(([key]) => key.toLowerCase() === clean.toLowerCase())?.[0];
    const key = existing || clean;
    change(key, { icon, removed: false, ...(type === 'expense' && { need }) });
    setName('');
    setError(null);
    message.success(`${key} added`);
    onAdded?.(type, key);
  };

  const remove = (key) => {
    if (active.length === 1) {
      message.warning('Keep at least one category');
      return;
    }
    change(key, { removed: true });
    const used = entries.filter((e) => e.type === type && e.category === key).length;
    if (used) message.info(`${key} removed. Its ${used} old transaction${used === 1 ? ' stays' : 's stay'} in your history.`);
  };

  return (
    <Modal title="Categories" open={open} onCancel={onClose} footer={null} width={480}>
      <Segmented
        block
        value={type}
        onChange={(t) => {
          setType(t);
          setIcon(firstIcon(t));
          setError(null);
        }}
        options={[
          { value: 'expense', label: 'Expenses' },
          { value: 'income', label: 'Income' },
          { value: 'saving', label: 'House' },
        ]}
      />
      <div className="myday-new-category">
        <div className="myday-icons" role="group" aria-label="Icon">
          {ICONS.map((i) => (
            <button key={i} type="button" aria-pressed={i === icon} className={i === icon ? 'is-selected' : undefined} onClick={() => setIcon(i)}>
              {i}
            </button>
          ))}
        </div>
        {type === 'expense' && (
          <Segmented
            block
            size="small"
            value={need}
            onChange={setNeed}
            options={Object.entries(NEEDS).map(([value, n]) => ({ value, label: n.label }))}
          />
        )}
        <div className="myday-new-category-name">
          <Input
            size="large"
            prefix={icon}
            value={name}
            maxLength={24}
            placeholder={type === 'saving' ? 'e.g. HNB savings' : 'New category name'}
            status={error ? 'error' : undefined}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            onPressEnter={add}
          />
          <Button type="primary" size="large" icon={<PlusOutlined />} onClick={add}>
            Add
          </Button>
        </div>
        {error && <Typography.Text type="danger">{error}</Typography.Text>}
      </div>

      <div className="myday-category-list">
        {active.map(([key, c]) => (
          <span key={key}>
            {c.icon} {key}
            <Button type="text" size="small" shape="circle" icon={<CloseOutlined />} aria-label={`Remove ${key}`} onClick={() => remove(key)} />
          </span>
        ))}
      </div>
      {removed.length > 0 && (
        <>
          <Typography.Paragraph type="secondary" style={{ margin: '16px 0 8px' }}>
            Removed. Tap to bring back.
          </Typography.Paragraph>
          <div className="myday-category-list">
            {removed.map(([key, c]) => (
              <button key={key} type="button" onClick={() => change(key, { removed: false })}>
                {c.icon} {key} <UndoOutlined />
              </button>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}
