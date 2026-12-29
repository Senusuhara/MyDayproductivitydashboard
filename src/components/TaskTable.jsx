import { App, Button, Checkbox, Empty, Popconfirm, Space, Table, Tag, Tooltip, Typography } from 'antd';
import { DeleteOutlined, EditOutlined, FieldTimeOutlined } from '@ant-design/icons';
import { PRIORITIES } from '../constants';
import { DATE_FORMAT, fromKey, prettyDate } from '../utils/date';
import celebrate from '../utils/celebrate';
import { useAppData } from '../context/AppDataContext';
import useIsPhone from '../hooks/useIsPhone';
import TaskList from './TaskList';

const priorityOrder = { high: 0, medium: 1, low: 2 };

/** Tasks with complete / edit / delete actions: a table, or a simpler list on phones. */
export default function TaskTable({ tasks, onEdit, showDate = false, compact = false, rowSelection }) {
  const { data, today, toggleTask, updateTask, deleteTask } = useAppData();
  const { message } = App.useApp();
  const isPhone = useIsPhone();

  const sorted = [...tasks].sort(
    (a, b) =>
      Number(a.completed) - Number(b.completed) ||
      priorityOrder[a.priority] - priorityOrder[b.priority] ||
      a.createdAt.localeCompare(b.createdAt),
  );

  const onToggle = (task) => {
    toggleTask(task.id);
    if (task.completed) return;
    const finishedToday =
      task.date === today && data.tasks.every((t) => t.date !== today || t.completed || t.id === task.id);
    if (isPhone && finishedToday) {
      celebrate();
      message.success('All done for today! 🎉');
    } else {
      message.success(`Nice! “${task.title}” completed`);
    }
  };

  const onTomorrow = (task) => {
    updateTask(task.id, { date: fromKey(today).add(1, 'day').format(DATE_FORMAT) });
    const key = `moved-${task.id}`;
    message.open({
      key,
      type: 'success',
      duration: 5,
      content: (
        <>
          Moved to tomorrow{' '}
          <Button
            type="link"
            size="small"
            onClick={() => {
              updateTask(task.id, { date: task.date });
              message.destroy(key);
            }}
          >
            Undo
          </Button>
        </>
      ),
    });
  };

  const onDelete = (task) => {
    deleteTask(task.id);
    message.info('Task deleted');
  };

  if (isPhone) {
    return (
      <TaskList
        tasks={sorted}
        onToggle={onToggle}
        onEdit={onEdit}
        onDelete={onDelete}
        onTomorrow={onTomorrow}
        showDate={showDate}
        compact={compact}
        selection={rowSelection}
      />
    );
  }

  const columns = [
    {
      key: 'done',
      width: 48,
      render: (_, t) => (
        <Checkbox checked={t.completed} onChange={() => onToggle(t)} aria-label={`Complete ${t.title}`} />
      ),
    },
    {
      title: 'Task',
      dataIndex: 'title',
      render: (title, t) => (
        <div className={t.completed ? 'myday-task-done' : undefined}>
          <Typography.Text strong={!t.completed}>{title}</Typography.Text>
          {t.notes && !compact && (
            <Typography.Paragraph type="secondary" style={{ margin: 0, fontSize: 12 }} ellipsis={{ rows: 1 }}>
              {t.notes}
            </Typography.Paragraph>
          )}
        </div>
      ),
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      width: 100,
      filters: compact ? undefined : Object.entries(PRIORITIES).map(([value, p]) => ({ value, text: p.label })),
      onFilter: (v, t) => t.priority === v,
      render: (p) => <Tag color={PRIORITIES[p]?.color}>{PRIORITIES[p]?.label}</Tag>,
    },
    !compact && {
      title: 'Category',
      dataIndex: 'category',
      width: 110,
      responsive: ['md'],
      render: (c) => <Tag bordered={false}>{c}</Tag>,
    },
    showDate && {
      title: 'Date',
      dataIndex: 'date',
      width: 150,
      responsive: ['sm'],
      sorter: (a, b) => a.date.localeCompare(b.date),
      render: (d) => prettyDate(d),
    },
    !compact && {
      title: 'Est.',
      dataIndex: 'estimateMins',
      width: 80,
      responsive: ['lg'],
      render: (m) =>
        m ? (
          <Space size={4}>
            <FieldTimeOutlined />
            {m}m
          </Space>
        ) : (
          '—'
        ),
    },
    {
      key: 'actions',
      width: 90,
      align: 'right',
      render: (_, t) => (
        <Space size={0}>
          <Tooltip title="Edit">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => onEdit(t)} />
          </Tooltip>
          <Popconfirm
            title="Delete this task?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => onDelete(t)}
          >
            <Tooltip title="Delete">
              <Button type="text" size="small" danger icon={<DeleteOutlined />} />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ].filter(Boolean);

  return (
    <Table
      rowKey="id"
      size={compact ? 'small' : 'middle'}
      columns={columns}
      dataSource={sorted}
      rowSelection={rowSelection}
      pagination={sorted.length > 10 ? { pageSize: 10, size: 'small' } : false}
      scroll={{ x: compact ? undefined : 560 }}
      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No tasks here" /> }}
    />
  );
}
