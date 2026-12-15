import { useMemo, useState } from 'react';
import { Alert, App, Button, Card, Col, Progress, Row, Space, Statistic, Tag, Typography } from 'antd';
import { CheckCircleOutlined, FireOutlined, PlusOutlined, TrophyOutlined } from '@ant-design/icons';
import { useAppData, useTasksFor } from '../context/AppDataContext';
import { computeScore, computeStreak, scoreLabel } from '../utils/productivity';
import { greeting, prettyDate } from '../utils/date';
import TaskTable from '../components/TaskTable';
import TaskFormModal from '../components/TaskFormModal';
import QuoteCard from '../components/QuoteCard';
import NewsHeadlines from '../components/NewsHeadlines';

export default function Dashboard({ navigate }) {
  const { data, today, addTask, updateTask, moveTasks } = useAppData();
  const { message } = App.useApp();
  const todays = useTasksFor(today);
  const [modal, setModal] = useState({ open: false, task: null });
  const { dailyGoal, scoreGoal, userName } = data.preferences;

  const completed = todays.filter((t) => t.completed).length;
  const score = computeScore(todays);
  const label = scoreLabel(score);
  const streak = useMemo(() => computeStreak(data.tasks, data.reports, scoreGoal), [data, scoreGoal]);
  const overdue = useMemo(
    () => data.tasks.filter((t) => !t.completed && t.date < today),
    [data.tasks, today],
  );
  const goalPct = Math.min(100, Math.round((completed / Math.max(1, dailyGoal)) * 100));

  const submit = (values) => {
    if (modal.task) updateTask(modal.task.id, values);
    else addTask(values);
    message.success(modal.task ? 'Task updated' : 'Task added');
    setModal({ open: false, task: null });
  };

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <div className="myday-hero">
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} md={14}>
            <Typography.Title level={2} style={{ margin: 0 }}>
              {greeting()}
              {userName ? `, ${userName}` : ''} 👋
            </Typography.Title>
            <Typography.Text style={{ opacity: 0.9 }}>
              {prettyDate(today)} ·{' '}
              {todays.length
                ? `${completed} of ${todays.length} tasks done`
                : 'Plan your day by adding a few tasks'}
            </Typography.Text>
            <div style={{ marginTop: 16 }}>
              <Button
                size="large"
                icon={<PlusOutlined />}
                onClick={() => setModal({ open: true, task: null })}
              >
                Add task
              </Button>
            </div>
          </Col>
          <Col xs={24} md={10} style={{ textAlign: 'center' }}>
            <Progress
              type="dashboard"
              percent={score ?? 0}
              size={150}
              strokeColor="#fff"
              trailColor="rgba(255,255,255,.25)"
              format={(p) => <span style={{ color: '#fff' }}>{score == null ? '—' : `${p}`}</span>}
            />
            <div>
              <Typography.Text strong>Productivity score · {label.text}</Typography.Text>
            </div>
          </Col>
        </Row>
      </div>

      {overdue.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message={`You have ${overdue.length} unfinished task${overdue.length > 1 ? 's' : ''} from previous days.`}
          action={
            <Space>
              <Button
                size="small"
                type="primary"
                onClick={() => {
                  moveTasks(
                    overdue.map((t) => t.id),
                    today,
                  );
                  message.success('Moved to today');
                }}
              >
                Move to today
              </Button>
              <Button size="small" onClick={() => navigate('tasks')}>
                Review
              </Button>
            </Space>
          }
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={12} lg={6}>
          <Card className="myday-stat">
            <Statistic title="Completed today" value={completed} suffix={`/ ${todays.length}`} prefix={<CheckCircleOutlined />} />
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card className="myday-stat">
            <Statistic title="Daily goal" value={goalPct} suffix="%" prefix={<TrophyOutlined />} />
            <Progress percent={goalPct} showInfo={false} size="small" />
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card className="myday-stat">
            <Statistic
              title={`Streak (score ≥ ${scoreGoal})`}
              value={streak}
              suffix={streak === 1 ? 'day' : 'days'}
              prefix={<FireOutlined style={{ color: '#f97316' }} />}
            />
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card className="myday-stat">
            <Statistic
              title="High priority left"
              value={todays.filter((t) => t.priority === 'high' && !t.completed).length}
              valueStyle={{ color: '#ef4444' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={15}>
          <Card
            title="Today's tasks"
            extra={
              <Space>
                <Tag color={label.color}>{label.text}</Tag>
                <Button type="link" onClick={() => navigate('tasks')}>
                  All tasks
                </Button>
              </Space>
            }
          >
            <TaskTable tasks={todays} compact onEdit={(task) => setModal({ open: true, task })} />
          </Card>
        </Col>
        <Col xs={24} xl={9}>
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <QuoteCard />
            <Card
              title="End-of-day review"
              extra={
                <Button type="link" onClick={() => navigate('review')}>
                  Open
                </Button>
              }
            >
              {data.reports[today] && !data.reports[today].autoGenerated ? (
                <Typography.Text>
                  ✅ Today's review is saved. You can still update it until midnight.
                </Typography.Text>
              ) : (
                <Typography.Text type="secondary">
                  Reflect on your wins and plan tomorrow. Reviews are kept forever as your history.
                </Typography.Text>
              )}
            </Card>
          </Space>
        </Col>
      </Row>

      <NewsHeadlines onOpen={() => navigate('news')} />

      <TaskFormModal
        open={modal.open}
        task={modal.task}
        defaultDate={today}
        onCancel={() => setModal({ open: false, task: null })}
        onSubmit={submit}
      />
    </Space>
  );
}
