import { useMemo, useState } from 'react';
import { Card, Col, Empty, Row, Segmented, Space, Statistic, Table, theme, Typography } from 'antd';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppData } from '../context/AppDataContext';
import { seriesForDays } from '../utils/productivity';
import { lastNDays, fromKey } from '../utils/date';
import { CATEGORIES, MOODS, PRIORITIES } from '../constants';
import { CHART_COLORS } from '../theme';
import useIsPhone from '../hooks/useIsPhone';

const PRIORITY_COLORS = { high: CHART_COLORS.danger, medium: CHART_COLORS.warning, low: CHART_COLORS.success };
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Analytics() {
  const { data } = useAppData();
  const { token } = theme.useToken();
  const [range, setRange] = useState(30);
  const isPhone = useIsPhone();

  const series = useMemo(() => seriesForDays(data.tasks, data.reports, range), [data, range]);
  const days = useMemo(() => new Set(lastNDays(range)), [range]);
  const tasksInRange = useMemo(() => data.tasks.filter((t) => days.has(t.date)), [data.tasks, days]);

  const scored = series.filter((d) => d.score != null);
  const avgScore = scored.length ? Math.round(scored.reduce((s, d) => s + d.score, 0) / scored.length) : null;
  const total = series.reduce((s, d) => s + d.total, 0);
  const done = series.reduce((s, d) => s + d.completed, 0);
  const moods = Object.values(data.reports).filter((r) => days.has(r.date) && r.mood);
  const avgMood = moods.length ? moods.reduce((s, r) => s + r.mood, 0) / moods.length : null;

  const byPriority = Object.keys(PRIORITIES).map((p) => {
    const list = tasksInRange.filter((t) => t.priority === p);
    return { key: p, name: PRIORITIES[p].label, value: list.length, done: list.filter((t) => t.completed).length };
  });

  const byCategory = CATEGORIES.map((c) => {
    const list = tasksInRange.filter((t) => t.category === c);
    return { name: c, total: list.length, completed: list.filter((t) => t.completed).length };
  }).filter((c) => c.total > 0);

  const byWeekday = WEEKDAYS.map((name, i) => {
    const ds = scored.filter((d) => fromKey(d.date).isoWeekday() === i + 1);
    return { name, score: ds.length ? Math.round(ds.reduce((s, d) => s + d.score, 0) / ds.length) : 0 };
  });

  const axis = { stroke: token.colorTextSecondary, fontSize: 12 };
  const grid = <CartesianGrid strokeDasharray="3 3" stroke={token.colorBorderSecondary} />;
  const tooltipStyle = {
    contentStyle: { background: token.colorBgElevated, border: `1px solid ${token.colorBorder}`, borderRadius: 8 },
    labelStyle: { color: token.colorText },
  };
  const tick = Math.max(0, Math.ceil(range / (isPhone ? 4 : 8)) - 1);

  if (!data.tasks.length) {
    return (
      <Card>
        <Empty description="Add and complete some tasks to see your analytics." />
      </Card>
    );
  }

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Space style={{ width: '100%', justifyContent: 'space-between' }} wrap>
        <Typography.Text type="secondary">All calculations run locally in your browser.</Typography.Text>
        <Segmented
          value={range}
          onChange={setRange}
          options={[
            { value: 7, label: '7 days' },
            { value: 14, label: '14 days' },
            { value: 30, label: '30 days' },
            { value: 90, label: '90 days' },
          ]}
        />
      </Space>

      <Row gutter={[16, 16]}>
        <Col xs={12} md={6}>
          <Card className="myday-stat">
            <Statistic title="Average score" value={avgScore ?? '—'} suffix={avgScore != null ? '/ 100' : ''} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card className="myday-stat">
            <Statistic title="Completion rate" value={total ? Math.round((done / total) * 100) : 0} suffix="%" />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card className="myday-stat">
            <Statistic title="Tasks completed" value={done} suffix={`/ ${total}`} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card className="myday-stat">
            <Statistic
              title="Average mood"
              value={avgMood ? `${MOODS[Math.round(avgMood) - 1]} ${avgMood.toFixed(1)}` : '—'}
            />
          </Card>
        </Col>
      </Row>

      <Card title="Productivity score trend">
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={series} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={token.colorPrimary} stopOpacity={0.4} />
                <stop offset="100%" stopColor={token.colorPrimary} stopOpacity={0} />
              </linearGradient>
            </defs>
            {grid}
            <XAxis dataKey="label" tick={axis} interval={tick} />
            <YAxis domain={[0, 100]} tick={axis} />
            <Tooltip {...tooltipStyle} />
            <Area
              type="monotone"
              dataKey="score"
              name="Score"
              stroke={token.colorPrimary}
              strokeWidth={2}
              fill="url(#scoreFill)"
              connectNulls
            />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card title="Tasks planned vs completed">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={series} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                {grid}
                <XAxis dataKey="label" tick={axis} interval={tick} />
                <YAxis allowDecimals={false} tick={axis} />
                <Tooltip {...tooltipStyle} />
                <Legend />
                <Bar dataKey="total" name="Planned" fill={CHART_COLORS.muted} radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill={CHART_COLORS.success} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="Tasks by priority">
            {tasksInRange.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={byPriority} dataKey="value" nameKey="name" innerRadius={60} outerRadius={95} paddingAngle={3}>
                    {byPriority.map((p) => (
                      <Cell key={p.key} fill={PRIORITY_COLORS[p.key]} />
                    ))}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="No tasks in this range" />
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Average score by weekday">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={byWeekday} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                {grid}
                <XAxis dataKey="name" tick={axis} />
                <YAxis domain={[0, 100]} tick={axis} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="score" name="Avg score" fill={token.colorPrimary} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="Categories">
            <Table
              size="small"
              rowKey="name"
              pagination={false}
              dataSource={byCategory}
              locale={{ emptyText: 'No tasks in this range' }}
              columns={[
                { title: 'Category', dataIndex: 'name' },
                { title: 'Planned', dataIndex: 'total', sorter: (a, b) => a.total - b.total },
                { title: 'Done', dataIndex: 'completed' },
                {
                  title: 'Rate',
                  render: (_, r) => `${Math.round((r.completed / r.total) * 100)}%`,
                  sorter: (a, b) => a.completed / a.total - b.completed / b.total,
                },
              ]}
            />
            <Typography.Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0, fontSize: 12 }}>
              Priority completion:{' '}
              {byPriority.map((p) => `${p.name} ${p.value ? Math.round((p.done / p.value) * 100) : 0}%`).join(' · ')}
            </Typography.Paragraph>
          </Card>
        </Col>
      </Row>
    </Space>
  );
}
