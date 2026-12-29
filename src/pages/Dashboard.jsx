import { useMemo, useState } from 'react';
import { Alert, App, Button, Card, Col, Progress, Row, Space, Statistic, Tag, Typography } from 'antd';
import {
  CheckCircleFilled,
  CheckCircleOutlined,
  FireOutlined,
  MoonOutlined,
  PlusOutlined,
  RightOutlined,
  TrophyOutlined,
} from '@ant-design/icons';
import { useAppData, useTasksFor } from '../context/AppDataContext';
import { computeScore, computeStreak, hasWrittenReview, scoreGradient, scoreLabel } from '../utils/productivity';
import { greeting, prettyDate } from '../utils/date';
import useIsPhone from '../hooks/useIsPhone';
import TaskTable from '../components/TaskTable';
import TaskFormModal from '../components/TaskFormModal';
import HeroQuote from '../components/HeroQuote';
import PhoneQuote from '../components/PhoneQuote';
import WeekStrip from '../components/WeekStrip';
import NewsHeadlines from '../components/NewsHeadlines';

export default function Dashboard({ navigate }) {
  const { data, today, addTask, updateTask, moveTasks } = useAppData();
  const { message } = App.useApp();
  const isPhone = useIsPhone();
  const todays = useTasksFor(today);
  const [pickedDay, setPickedDay] = useState(null); // phones: day chosen in the week strip
  const day = (isPhone && pickedDay) || today;
  const dayTasks = useTasksFor(day);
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
  const hasReview = hasWrittenReview(data.reports[today]);
  const goalPct = Math.min(100, Math.round((completed / Math.max(1, dailyGoal)) * 100));

  const submit = (values) => {
    if (modal.task) updateTask(modal.task.id, values);
    else addTask(values);
    message.success(modal.task ? 'Task updated' : 'Task added');
    setModal({ open: false, task: null });
  };

  const banner = isPhone ? (
    <div className="myday-hero myday-hero-phone" style={{ background: scoreGradient(score) }}>
      <div>
        <Typography.Title level={3} style={{ margin: 0 }}>
          {greeting()}
          {userName ? `, ${userName}` : ''} 👋
        </Typography.Title>
        <Typography.Text>{prettyDate(today)}</Typography.Text>
        <Typography.Text strong style={{ display: 'block', marginTop: 8 }}>
          {todays.length ? `${completed} of ${todays.length} done · ${label.text}` : 'Tap + to plan your day'}
        </Typography.Text>
      </div>
      <Progress
        type="circle"
        percent={score ?? 0}
        size={76}
        strokeWidth={9}
        strokeColor="#fff"
        trailColor="rgba(255,255,255,.25)"
        format={(p) => <b style={{ color: '#fff' }}>{score == null ? '—' : `${p}%`}</b>}
      />
    </div>
  ) : (
    <div className="myday-hero" style={{ background: scoreGradient(score) }}>
      <Row gutter={[16, 16]} align="middle">
        <Col xs={24} lg={8}>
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
        </Col>
        <Col xs={24} md={14} lg={10}>
          <HeroQuote />
        </Col>
        <Col xs={24} md={10} lg={6} style={{ textAlign: 'center' }}>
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
  );

  const openProgress = () => navigate('tasks/progress');
  const openStats = {
    hoverable: true,
    role: 'button',
    tabIndex: 0,
    onClick: openProgress,
    onKeyDown: (e) => e.key === 'Enter' && openProgress(),
  };
  const stats = (
    <Row gutter={[12, 12]}>
      <Col xs={12} lg={6}>
        <Card className="myday-stat" {...openStats}>
          <Statistic title="Completed today" value={completed} suffix={`/ ${todays.length}`} prefix={<CheckCircleOutlined />} />
        </Card>
      </Col>
      <Col xs={12} lg={6}>
        <Card className="myday-stat" {...openStats}>
          <Statistic title="Daily goal" value={goalPct} suffix="%" prefix={<TrophyOutlined />} />
          <Progress percent={goalPct} showInfo={false} size="small" />
        </Card>
      </Col>
      <Col xs={12} lg={6}>
        <Card className="myday-stat" {...openStats}>
          <Statistic
            title={`Streak (score ≥ ${scoreGoal})`}
            value={streak}
            suffix={streak === 1 ? 'day' : 'days'}
            prefix={<FireOutlined style={{ color: '#f97316' }} />}
          />
        </Card>
      </Col>
      <Col xs={12} lg={6}>
        <Card className="myday-stat" {...openStats}>
          <Statistic
            title="High priority left"
            value={todays.filter((t) => t.priority === 'high' && !t.completed).length}
            valueStyle={{ color: '#ef4444' }}
          />
        </Card>
      </Col>
    </Row>
  );

  const todaysTasks = (
    <Card
      title={day === today ? "Today's tasks" : prettyDate(day)}
      extra={
        <Space size={8}>
          {!isPhone && <Tag color={label.color}>{label.text}</Tag>}
          <Button type="link" onClick={() => navigate('tasks')}>
            All tasks
          </Button>
          {!isPhone && (
            <Button
              icon={hasReview ? <CheckCircleFilled style={{ color: '#16a34a' }} /> : <CheckCircleOutlined />}
              onClick={() => navigate('tasks/day-end')}
            >
              Day End
            </Button>
          )}
          <Button
            type="primary"
            shape={isPhone ? 'circle' : 'default'}
            icon={<PlusOutlined />}
            aria-label="Add task"
            onClick={() => setModal({ open: true, task: null })}
          >
            {isPhone ? null : 'Add task'}
          </Button>
        </Space>
      }
    >
      <TaskTable tasks={dayTasks} compact onEdit={(task) => setModal({ open: true, task })} />
      {isPhone && day === today && (
        <button type="button" className="myday-day-end" onClick={() => navigate('tasks/day-end')}>
          {hasReview ? <CheckCircleFilled className="myday-day-end-icon" /> : <MoonOutlined className="myday-day-end-icon" />}
          <span className="myday-day-end-text">
            <b>Day End</b>
            <small>{hasReview ? 'Done for today. Tap to edit.' : 'Three quick questions about today'}</small>
          </span>
          <RightOutlined />
        </button>
      )}
    </Card>
  );

  return (
    <Space direction="vertical" size={isPhone ? 12 : 16} style={{ width: '100%' }}>
      {banner}

      {overdue.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message={
            isPhone
              ? `${overdue.length} unfinished from before`
              : `You have ${overdue.length} unfinished task${overdue.length > 1 ? 's' : ''} from previous days.`
          }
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
              {!isPhone && (
                <Button size="small" onClick={() => navigate('tasks')}>
                  Review
                </Button>
              )}
            </Space>
          }
        />
      )}

      {/* On a phone the quote and tasks come first; on a wide screen the figures fit above the tasks. */}
      {isPhone ? (
        <>
          <PhoneQuote />
          <WeekStrip
            data={data}
            today={today}
            value={day}
            onChange={(key) => setPickedDay(key === today ? null : key)}
          />
          {todaysTasks}
          {stats}
        </>
      ) : (
        <>
          {stats}
          {todaysTasks}
        </>
      )}

      <NewsHeadlines onOpen={() => navigate('news')} />

      <TaskFormModal
        open={modal.open}
        task={modal.task}
        defaultDate={day}
        onCancel={() => setModal({ open: false, task: null })}
        onSubmit={submit}
      />
    </Space>
  );
}
