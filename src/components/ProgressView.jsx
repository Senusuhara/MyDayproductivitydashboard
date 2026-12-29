import { useMemo, useState } from 'react';
import { Button, Calendar, Card, Col, Empty, Progress, Row, Segmented, Space, Statistic, theme, Typography } from 'antd';
import { BulbOutlined, FireOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppData } from '../context/AppDataContext';
import { computeStreak, scoreColor, scoreForDay, scoreTone, seriesForDays } from '../utils/productivity';
import { DATE_FORMAT, fromKey } from '../utils/date';
import { CATEGORIES, MOODS, PRIORITIES } from '../constants';
import { CHART_COLORS } from '../theme';
import useIsPhone from '../hooks/useIsPhone';
import DayDetails from './DayDetails';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CHARTS = [
  { value: 'score', label: 'Score' },
  { value: 'tasks', label: 'Tasks' },
  { value: 'weekday', label: 'Weekdays' },
];

const average = (list) => (list.length ? list.reduce((sum, n) => sum + n, 0) / list.length : null);
const percent = (done, total) => (total ? Math.round((done / total) * 100) : 0);

/** Score, charts, breakdown and calendar. Tapping any day opens its details. */
export default function ProgressView({ onReview }) {
  const { data, today } = useAppData();
  const { token } = theme.useToken();
  const isPhone = useIsPhone();
  const [range, setRange] = useState(7);
  const [chart, setChart] = useState('score');
  const [split, setSplit] = useState('priority');
  const [month, setMonth] = useState(() => fromKey(today));
  const [day, setDay] = useState(today);
  const [dayOpen, setDayOpen] = useState(false);
  const { scoreGoal } = data.preferences;

  const openDay = (key) => {
    setDay(key);
    setDayOpen(true);
  };

  // `today` is a dependency so the range moves on at midnight.
  const series = useMemo(() => seriesForDays(data.tasks, data.reports, range), [data, range, today]);
  const streak = useMemo(() => computeStreak(data.tasks, data.reports, scoreGoal), [data, scoreGoal, today]);

  if (!data.tasks.length && !Object.keys(data.reports).length) {
    return (
      <Card>
        <Empty description="Add and finish a few tasks to see your progress." />
      </Card>
    );
  }

  const days = new Set(series.map((d) => d.date));
  const scored = series.filter((d) => d.score != null);
  const avgScore = average(scored.map((d) => d.score));
  const total = series.reduce((sum, d) => sum + d.total, 0);
  const done = series.reduce((sum, d) => sum + d.completed, 0);
  const avgMood = average(series.map((d) => data.reports[d.date]?.mood).filter(Boolean));

  const byWeekday = WEEKDAYS.map((name, i) => ({
    name,
    score: average(scored.filter((d) => fromKey(d.date).isoWeekday() === i + 1).map((d) => d.score)),
  })).map((d) => ({ ...d, score: d.score == null ? null : Math.round(d.score) }));
  const known = byWeekday.filter((d) => d.score != null);
  // One week has each weekday only once, so there is nothing to compare yet.
  const bestDay = range > 7 && known.length > 1 ? known.reduce((a, b) => (b.score > a.score ? b : a)) : null;

  const inRange = data.tasks.filter((t) => days.has(t.date));
  const groups = (
    split === 'priority'
      ? Object.entries(PRIORITIES).map(([key, p]) => [p.label, inRange.filter((t) => t.priority === key)])
      : CATEGORIES.map((c) => [c, inRange.filter((t) => t.category === c)])
  )
    .filter(([, list]) => list.length)
    .map(([name, list]) => ({ name, total: list.length, done: list.filter((t) => t.completed).length }));

  const axis = { stroke: token.colorTextSecondary, fontSize: 12 };
  const tick = Math.max(0, Math.ceil(range / (isPhone ? 4 : 8)) - 1);
  const margin = { top: 10, right: 22, left: -20, bottom: 0 };
  const grid = <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={token.colorBorderSecondary} />;
  const tooltip = (
    <Tooltip
      contentStyle={{ background: token.colorBgElevated, border: `1px solid ${token.colorBorder}`, borderRadius: 8 }}
      labelStyle={{ color: token.colorText }}
      cursor={{ fill: token.colorFillTertiary, stroke: token.colorBorder }}
    />
  );
  const onChartClick = (state) => {
    const point = state?.activeTooltipIndex == null ? null : series[Number(state.activeTooltipIndex)];
    if (point) openDay(point.date);
  };

  const charts = {
    score: (
      <AreaChart data={series} margin={margin} onClick={onChartClick} style={{ cursor: 'pointer' }}>
        <defs>
          <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={token.colorPrimary} stopOpacity={0.4} />
            <stop offset="100%" stopColor={token.colorPrimary} stopOpacity={0} />
          </linearGradient>
        </defs>
        {grid}
        <XAxis dataKey="label" tick={axis} interval={tick} />
        <YAxis domain={[0, 100]} tick={axis} />
        {tooltip}
        <Area
          type="monotone"
          dataKey="score"
          name="Score"
          stroke={token.colorPrimary}
          strokeWidth={2}
          fill="url(#scoreFill)"
          dot={range === 7}
          connectNulls
        />
      </AreaChart>
    ),
    tasks: (
      <BarChart data={series} margin={margin} onClick={onChartClick} style={{ cursor: 'pointer' }}>
        {grid}
        <XAxis dataKey="label" tick={axis} interval={tick} />
        <YAxis allowDecimals={false} tick={axis} />
        {tooltip}
        <Legend />
        <Bar dataKey="total" name="Planned" fill={CHART_COLORS.muted} radius={[4, 4, 0, 0]} />
        <Bar dataKey="completed" name="Done" fill={CHART_COLORS.success} radius={[4, 4, 0, 0]} />
      </BarChart>
    ),
    weekday: (
      <BarChart data={byWeekday} margin={margin}>
        {grid}
        <XAxis dataKey="name" tick={axis} />
        <YAxis domain={[0, 100]} tick={axis} />
        {tooltip}
        <Bar dataKey="score" name="Average score" fill={token.colorPrimary} radius={[4, 4, 0, 0]} />
      </BarChart>
    ),
  };

  const dateCell = (d) => {
    const key = d.format(DATE_FORMAT);
    const score = key > today ? null : scoreForDay(data.tasks, data.reports, key);
    const planned = score == null && data.tasks.some((t) => t.date === key);
    const outside = d.month() !== month.month();
    return (
      <div
        className={`myday-heat${scoreTone(score)}${planned ? ' is-planned' : ''}${key === today ? ' is-today' : ''}${outside ? ' is-outside' : ''}`}
        title={score == null ? undefined : `Score ${score}`}
      >
        {d.date()}
      </div>
    );
  };

  const stats = [
    { title: 'Average score', value: avgScore == null ? '—' : Math.round(avgScore) },
    { title: 'Tasks done', value: done, suffix: `/ ${total}` },
    {
      title: `Streak (score ≥ ${scoreGoal})`,
      value: streak,
      suffix: streak === 1 ? 'day' : 'days',
      prefix: <FireOutlined style={{ color: '#f97316' }} />,
    },
    { title: 'Average mood', value: avgMood ? `${MOODS[Math.round(avgMood) - 1]} ${avgMood.toFixed(1)}` : '—' },
  ];

  return (
    <Space direction="vertical" size={isPhone ? 12 : 16} style={{ width: '100%' }}>
      <Segmented
        block={isPhone}
        value={range}
        onChange={setRange}
        options={[7, 30, 90].map((n) => ({ value: n, label: `${n} days` }))}
      />

      <Row gutter={[12, 12]}>
        {stats.map((s) => (
          <Col key={s.title} xs={12} md={6}>
            <Card className="myday-stat">
              <Statistic {...s} />
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={isPhone ? [12, 12] : [16, 16]}>
        <Col xs={24} lg={14}>
          <Space direction="vertical" size={isPhone ? 12 : 16} style={{ width: '100%' }}>
            <Card
              title={isPhone ? null : 'Trend'}
              extra={isPhone ? null : <Segmented value={chart} onChange={setChart} options={CHARTS} />}
            >
              {isPhone && <Segmented block value={chart} onChange={setChart} options={CHARTS} style={{ marginBottom: 12 }} />}
              <ResponsiveContainer width="100%" height={isPhone ? 220 : 270}>
                {charts[chart]}
              </ResponsiveContainer>
              {chart !== 'weekday' && (
                <Typography.Text type="secondary" className="myday-chart-hint">
                  Tap a day to open it
                </Typography.Text>
              )}
            </Card>
            {bestDay && (
              <div className="myday-insight">
                <BulbOutlined />
                <span>
                  Your strongest day is <b>{fromKey(today).isoWeekday(WEEKDAYS.indexOf(bestDay.name) + 1).format('dddd')}</b>,
                  with an average score of {bestDay.score}.
                </span>
              </div>
            )}
          </Space>
        </Col>
        <Col xs={24} lg={10}>
          <Card
            title={month.format('MMMM YYYY')}
            extra={
              <Space size={0}>
                <Button type="text" aria-label="Previous month" icon={<LeftOutlined />} onClick={() => setMonth(month.subtract(1, 'month'))} />
                <Button type="text" aria-label="Next month" icon={<RightOutlined />} onClick={() => setMonth(month.add(1, 'month'))} />
              </Space>
            }
          >
            <Calendar
              fullscreen={false}
              value={month}
              headerRender={() => null}
              fullCellRender={(d) => dateCell(d)}
              onSelect={(d) => {
                setMonth(d);
                openDay(d.format(DATE_FORMAT));
              }}
            />
            <div className="myday-heat-legend">
              <span><i className="myday-heat is-good" /> 70+</span>
              <span><i className="myday-heat is-fair" /> 40–69</span>
              <span><i className="myday-heat is-low" /> under 40</span>
              <span><i className="myday-heat is-planned" /> planned</span>
            </div>
          </Card>
        </Col>
      </Row>

      <Card
        title="Where you finish most"
        extra={
          <Segmented
            size={isPhone ? 'small' : 'middle'}
            value={split}
            onChange={setSplit}
            options={[
              { value: 'priority', label: 'Priority' },
              { value: 'category', label: 'Category' },
            ]}
          />
        }
      >
        {groups.length ? (
          groups.map((g) => (
            <div key={g.name} className="myday-split">
              <span>{g.name}</span>
              <Progress
                percent={percent(g.done, g.total)}
                strokeColor={scoreColor(percent(g.done, g.total))}
                format={() => `${g.done}/${g.total}`}
              />
            </div>
          ))
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={`No tasks in the last ${range} days`} />
        )}
      </Card>

      <DayDetails date={day} open={dayOpen} onClose={() => setDayOpen(false)} onReview={onReview} />
    </Space>
  );
}
