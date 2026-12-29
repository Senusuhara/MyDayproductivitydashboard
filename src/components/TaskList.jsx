import { App, Button, Checkbox, Dropdown, Empty, List, Tag } from 'antd';
import { DeleteOutlined, EditOutlined, MoreOutlined } from '@ant-design/icons';
import { PRIORITIES } from '../constants';
import { prettyDate } from '../utils/date';

/** Phone version of the task table: one row per task, nothing to scroll sideways. */
export default function TaskList({ tasks, onToggle, onEdit, onDelete, showDate, compact, selection }) {
  const { modal } = App.useApp();

  const confirmDelete = (task) =>
    modal.confirm({
      title: 'Delete this task?',
      content: task.title,
      okText: 'Delete',
      okButtonProps: { danger: true },
      onOk: () => onDelete(task),
    });

  const menuFor = (task) => ({
    items: [
      { key: 'edit', icon: <EditOutlined />, label: 'Edit' },
      { key: 'delete', icon: <DeleteOutlined />, label: 'Delete', danger: true },
    ],
    onClick: ({ key }) => (key === 'edit' ? onEdit(task) : confirmDelete(task)),
  });

  const pick = (id) =>
    selection.onChange(
      selection.selectedRowKeys.includes(id)
        ? selection.selectedRowKeys.filter((k) => k !== id)
        : [...selection.selectedRowKeys, id],
    );

  const details = (t) =>
    [showDate && prettyDate(t.date), !compact && t.category, t.estimateMins && `${t.estimateMins} min`]
      .filter(Boolean)
      .join(' · ');

  return (
    <List
      className="myday-tasklist"
      dataSource={tasks}
      rowKey="id"
      pagination={tasks.length > 20 ? { pageSize: 20, size: 'small', align: 'center' } : false}
      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No tasks here" /> }}
      renderItem={(t) => (
        <List.Item className={t.completed ? 'myday-task myday-task-finished' : 'myday-task'}>
          <label className="myday-task-check">
            <Checkbox
              checked={selection ? selection.selectedRowKeys.includes(t.id) : t.completed}
              onChange={() => (selection ? pick(t.id) : onToggle(t))}
              aria-label={`${selection ? 'Select' : 'Complete'} ${t.title}`}
            />
          </label>
          <button type="button" className="myday-task-body" onClick={() => (selection ? pick(t.id) : onEdit(t))}>
            <span className="myday-task-title">{t.title}</span>
            <span className="myday-task-meta">
              <Tag color={PRIORITIES[t.priority]?.color}>{PRIORITIES[t.priority]?.label}</Tag>
              {details(t)}
            </span>
          </button>
          {!selection && (
            <Dropdown menu={menuFor(t)} trigger={['click']} placement="bottomRight">
              <Button type="text" size="large" icon={<MoreOutlined />} aria-label={`More for ${t.title}`} />
            </Dropdown>
          )}
        </List.Item>
      )}
    />
  );
}
