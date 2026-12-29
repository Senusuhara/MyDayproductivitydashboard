import { useMemo, useState } from 'react';
import { App, Badge, Button, Card, DatePicker, Input, Select, Space, Tabs } from 'antd';
import { PlusOutlined, SearchOutlined, SwapRightOutlined } from '@ant-design/icons';
import { useAppData } from '../context/AppDataContext';
import { CATEGORIES, PRIORITIES } from '../constants';
import useIsPhone from '../hooks/useIsPhone';
import { DATE_FORMAT } from '../utils/date';
import TaskTable from './TaskTable';
import TaskFormModal from './TaskFormModal';

/** The task list with search, filters and bulk move. */
export default function TaskManager() {
  const { data, today, addTask, updateTask, moveTasks } = useAppData();
  const { message } = App.useApp();
  const [tab, setTab] = useState('today');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState();
  const [priority, setPriority] = useState();
  const [selecting, setSelecting] = useState(false); // phones: tapping a task selects it
  const isPhone = useIsPhone();
  const [selected, setSelected] = useState([]);
  const [modal, setModal] = useState({ open: false, task: null });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.tasks.filter(
      (t) =>
        (!q || t.title.toLowerCase().includes(q) || t.notes?.toLowerCase().includes(q)) &&
        (!category || t.category === category) &&
        (!isPhone || !priority || t.priority === priority), // the table has its own priority filter
    );
  }, [data.tasks, query, category, priority, isPhone]);

  const groups = {
    today: filtered.filter((t) => t.date === today),
    upcoming: filtered.filter((t) => t.date > today),
    overdue: filtered.filter((t) => t.date < today && !t.completed),
    completed: filtered.filter((t) => t.completed),
    all: filtered,
  };

  const submit = (values) => {
    if (modal.task) updateTask(modal.task.id, values);
    else addTask(values);
    message.success(modal.task ? 'Task updated' : 'Task added');
    setModal({ open: false, task: null });
  };

  const stopSelecting = () => {
    setSelected([]);
    setSelecting(false);
  };

  const tabLabel = (text, n, color) => isPhone ? `${text} ${n}` : (
    <Space size={6}>
      {text}
      <Badge count={n} showZero color={color} overflowCount={999} />
    </Space>
  );

  const table = (list) => (
    <TaskTable
      tasks={list}
      showDate={tab !== 'today'}
      onEdit={(task) => setModal({ open: true, task })}
      rowSelection={isPhone && !selecting ? undefined : { selectedRowKeys: selected, onChange: setSelected }}
    />
  );

  return (
    <Card
      title={isPhone ? 'My tasks' : 'Task manager'}
      extra={
        <Space>
          {isPhone && (
            <Button type="text" onClick={() => (selecting ? stopSelecting() : setSelecting(true))}>
              {selecting ? 'Cancel' : 'Select'}
            </Button>
          )}
          <Button
            type="primary"
            shape={isPhone ? 'circle' : 'default'}
            icon={<PlusOutlined />}
            aria-label="New task"
            onClick={() => setModal({ open: true, task: null })}
          >
            {isPhone ? null : 'New task'}
          </Button>
        </Space>
      }
    >
      <Space wrap className="myday-filters">
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Search tasks"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ width: 220 }}
        />
        <Select
          allowClear
          placeholder="Category"
          value={category}
          onChange={setCategory}
          style={{ width: 160 }}
          options={CATEGORIES.map((c) => ({ value: c, label: c }))}
        />
        {isPhone && (
          <Select
            allowClear
            placeholder="Priority"
            value={priority}
            onChange={setPriority}
            options={Object.entries(PRIORITIES).map(([value, p]) => ({ value, label: p.label }))}
          />
        )}
        {selecting && selected.length === 0 && 'Tap the tasks you want to move.'}
        {selected.length > 0 && (
          <Space>
            <DatePicker
              placeholder={`Move ${selected.length} to…`}
              suffixIcon={<SwapRightOutlined />}
              inputReadOnly={isPhone}
              onChange={(d) => {
                if (!d) return;
                moveTasks(selected, d.format(DATE_FORMAT));
                message.success(`Moved ${selected.length} task(s)`);
                stopSelecting();
              }}
            />
            <Button onClick={() => setSelected([])}>{isPhone ? 'Clear' : 'Clear selection'}</Button>
          </Space>
        )}
      </Space>
      <Tabs
        activeKey={tab}
        tabBarGutter={isPhone ? 11 : undefined}
        onChange={(k) => {
          setTab(k);
          stopSelecting();
        }}
        items={[
          { key: 'today', label: tabLabel('Today', groups.today.length, '#16a34a'), children: table(groups.today) },
          { key: 'upcoming', label: tabLabel('Upcoming', groups.upcoming.length, '#0d9488'), children: table(groups.upcoming) },
          { key: 'overdue', label: tabLabel('Overdue', groups.overdue.length, '#ef4444'), children: table(groups.overdue) },
          { key: 'completed', label: tabLabel(isPhone ? 'Done' : 'Completed', groups.completed.length, '#65a30d'), children: table(groups.completed) },
          { key: 'all', label: tabLabel('All', groups.all.length, '#64748b'), children: table(groups.all) },
        ]}
      />
      <TaskFormModal
        open={modal.open}
        task={modal.task}
        defaultDate={today}
        onCancel={() => setModal({ open: false, task: null })}
        onSubmit={submit}
      />
    </Card>
  );
}
