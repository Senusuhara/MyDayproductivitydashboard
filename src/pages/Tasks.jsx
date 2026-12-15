import { useMemo, useState } from 'react';
import { App, Badge, Button, Card, DatePicker, Input, Select, Space, Tabs } from 'antd';
import { PlusOutlined, SearchOutlined, SwapRightOutlined } from '@ant-design/icons';
import { useAppData } from '../context/AppDataContext';
import { CATEGORIES } from '../constants';
import { DATE_FORMAT } from '../utils/date';
import TaskTable from '../components/TaskTable';
import TaskFormModal from '../components/TaskFormModal';

export default function Tasks() {
  const { data, today, addTask, updateTask, moveTasks } = useAppData();
  const { message } = App.useApp();
  const [tab, setTab] = useState('today');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState();
  const [selected, setSelected] = useState([]);
  const [modal, setModal] = useState({ open: false, task: null });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.tasks.filter(
      (t) =>
        (!q || t.title.toLowerCase().includes(q) || t.notes?.toLowerCase().includes(q)) &&
        (!category || t.category === category),
    );
  }, [data.tasks, query, category]);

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

  const tabLabel = (text, n, color) => (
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
      rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
    />
  );

  return (
    <Card
      title="Task manager"
      extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModal({ open: true, task: null })}>
          New task
        </Button>
      }
    >
      <Space wrap style={{ marginBottom: 16 }}>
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
        {selected.length > 0 && (
          <Space>
            <DatePicker
              placeholder={`Move ${selected.length} to…`}
              suffixIcon={<SwapRightOutlined />}
              onChange={(d) => {
                if (!d) return;
                moveTasks(selected, d.format(DATE_FORMAT));
                message.success(`Moved ${selected.length} task(s)`);
                setSelected([]);
              }}
            />
            <Button onClick={() => setSelected([])}>Clear selection</Button>
          </Space>
        )}
      </Space>
      <Tabs
        activeKey={tab}
        onChange={(k) => {
          setTab(k);
          setSelected([]);
        }}
        items={[
          { key: 'today', label: tabLabel('Today', groups.today.length, '#4f46e5'), children: table(groups.today) },
          { key: 'upcoming', label: tabLabel('Upcoming', groups.upcoming.length, '#0ea5e9'), children: table(groups.upcoming) },
          { key: 'overdue', label: tabLabel('Overdue', groups.overdue.length, '#ef4444'), children: table(groups.overdue) },
          { key: 'completed', label: tabLabel('Completed', groups.completed.length, '#16a34a'), children: table(groups.completed) },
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
