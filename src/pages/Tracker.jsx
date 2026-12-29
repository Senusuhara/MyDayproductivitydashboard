import { useMemo, useState } from 'react';
import { Badge, Calendar, Card, Col, Descriptions, Empty, Progress, Row, Space, Statistic, Tag, Typography } from 'antd';
import { useAppData } from '../context/AppDataContext';
import { computeStreak, dayStats, scoreForDay, scoreLabel, seriesForDays } from '../utils/productivity';
import dayjs, { DATE_FORMAT, prettyDate } from '../utils/date';
import TaskTable from '../components/TaskTable';
import TaskFormModal from '../components/TaskFormModal';
import { MOODS } from '../constants';
import useIsPhone from '../hooks/useIsPhone';

const scoreColor = (s) => (s == null ? undefined : s >= 70 ? '#16a34a' : s >= 40 ? '#f59e0b' : '#ef4444');

export default function Tracker() {
  const { data, today, updateTask } = useAppData();
  const [selected, setSelected] = useState(today);
  const [editing, setEditing] = useState(null);
  const isPhone = useIsPhone();
  const { scoreGoal } = data.preferences;

  const week = useMemo(() => seriesForDays(data.tasks, data.reports, 7), [data]);
  const scored = week.filter((d) => d.score != null);
  const avg = scored.length ? Math.round(scored.reduce((s, d) => s + d.score, 0) / scored.length) : null;
  const weekDone = week.reduce((s, d) => s + d.completed, 0);
  const weekTotal = week.reduce((s, d) => s + d.total, 0);
  const best = scored.reduce((b, d) => (!b || d.score > b.score ? d : b), null);
  const streak = useMemo(() => computeStreak(data.tasks, data.reports, scoreGoal), [data, scoreGoal]);

  const sel = dayStats(data.tasks, selected);
  const selReport = data.reports[selected];
  const selScore = scoreForDay(data.tasks, data.reports, selected);
  const selTasks = data.tasks.filter((t) => t.date === selected);

  const cellRender = (current, info) => {
    if (info.type !== 'date') return info.originNode;
    const key = current.format(DATE_FORMAT);
    const s = scoreForDay(data.tasks, data.reports, key);
    if (s == null) return null;
    return (
      <div className="myday-cal-cell">
        <Badge color={scoreColor(s)} text={<span style={{ fontSize: 11 }}>{s}</span>} />
      </div>
    );
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Row gutter={[16, 16]}>
        <Col xs={12} md={6}>
          <Card className="myday-stat">
            <Statistic title="7-day avg score" value={avg ?? '—'} suffix={avg != null ? '/ 100' : ''} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card className="myday-stat">
            <Statistic title="Done this week" value={weekDone} suffix={`/ ${weekTotal}`} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card className="myday-stat">
            <Statistic title="Best day (7d)" value={best ? dayjs(best.date).format('ddd D') : '—'} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card className="myday-stat">
            <Statistic title="Current streak" value={streak} suffix={streak === 1 ? 'day' : 'days'} />
          </Card>
        </Col>
      </Row>

      <Card title="Last 7 days">
        <Row gutter={isPhone ? 4 : [12, 12]} wrap={!isPhone}>
          {week.map((d) => (
            <Col key={d.date} {...(isPhone ? { flex: '1 1 0' } : { sm: 6, md: 3 })} style={{ textAlign: 'center', ...(!isPhone && { flex: '1 0 auto' }) }}>
              <Progress
                type="circle"
                size={isPhone ? 38 : 64}
                percent={d.score ?? 0}
                strokeColor={scoreColor(d.score)}
                format={() => (d.score == null ? '—' : d.score)}
              />
              <div style={{ marginTop: 6, fontSize: 12 }}>
                {dayjs(d.date).format('ddd')}
                <br />
                <Typography.Text type="secondary">
                  {d.completed}/{d.total}
                </Typography.Text>
              </div>
            </Col>
          ))}
        </Row>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={14}>
          <Card title="Productivity calendar">
            <Calendar
              fullscreen={false}
              value={dayjs(selected)}
              onSelect={(d) => setSelected(d.format(DATE_FORMAT))}
              cellRender={cellRender}
            />
          </Card>
        </Col>
        <Col xs={24} xl={10}>
          <Card title={prettyDate(selected)} extra={<Tag color={scoreLabel(selScore).color}>{scoreLabel(selScore).text}</Tag>}>
            {sel.total === 0 && !selReport ? (
              <Empty description="No tasks recorded for this day" />
            ) : (
              <Space direction="vertical" style={{ width: '100%' }} size={16}>
                <Progress percent={selScore ?? 0} strokeColor={scoreColor(selScore)} />
                <Descriptions size="small" column={2} bordered>
                  <Descriptions.Item label="Tasks">{selReport?.totalTasks ?? sel.total}</Descriptions.Item>
                  <Descriptions.Item label="Completed">{selReport?.completedTasks ?? sel.completed}</Descriptions.Item>
                  <Descriptions.Item label="Mood">
                    {selReport?.mood ? MOODS[selReport.mood - 1] : '—'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Report">
                    {selReport ? (selReport.autoGenerated ? 'Auto snapshot' : 'Reviewed') : 'Live'}
                  </Descriptions.Item>
                </Descriptions>
                <TaskTable tasks={selTasks} compact onEdit={setEditing} />
              </Space>
            )}
          </Card>
        </Col>
      </Row>
      <TaskFormModal
        open={Boolean(editing)}
        task={editing}
        onCancel={() => setEditing(null)}
        onSubmit={(v) => {
          updateTask(editing.id, v);
          setEditing(null);
        }}
      />
    </Space>
  );
}
