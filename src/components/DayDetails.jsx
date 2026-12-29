import { useState } from 'react';
import { Button, Drawer, Empty, Progress, Typography } from 'antd';
import { EditOutlined } from '@ant-design/icons';
import { useAppData, useTasksFor } from '../context/AppDataContext';
import { dayStats, hasWrittenReview, scoreColor, scoreForDay, scoreLabel } from '../utils/productivity';
import { prettyDate } from '../utils/date';
import { MOODS, MOOD_LABELS } from '../constants';
import useIsPhone from '../hooks/useIsPhone';
import ReviewAnswers from './ReviewAnswers';
import TaskFormModal from './TaskFormModal';
import TaskTable from './TaskTable';

/** Slide-in panel with one day's score, answers and tasks. */
export default function DayDetails({ date, open, onClose, onReview }) {
  const { data, today, updateTask } = useAppData();
  const isPhone = useIsPhone();
  const [editing, setEditing] = useState(null);
  const tasks = useTasksFor(date);
  const report = data.reports[date];
  const stats = dayStats(data.tasks, date);
  const total = report?.totalTasks ?? stats.total;
  const score = scoreForDay(data.tasks, data.reports, date);

  return (
    <Drawer
      title={prettyDate(date)}
      open={open}
      onClose={onClose}
      placement={isPhone ? 'bottom' : 'right'}
      width={460}
      height="78vh"
      className="myday-day-details"
      extra={
        date <= today && (
          <Button icon={<EditOutlined />} onClick={() => onReview(date)}>
            {hasWrittenReview(report) ? 'Edit Day End' : 'Add Day End'}
          </Button>
        )
      }
    >
      {total > 0 && (
        <div className="myday-day-summary">
          <Progress
            type="circle"
            size={72}
            percent={score ?? 0}
            strokeColor={scoreColor(score)}
            format={() => score ?? '—'}
          />
          <div>
            <Typography.Text strong style={{ fontSize: 16 }}>
              {date > today ? 'Planned' : scoreLabel(score).text}
            </Typography.Text>
            <br />
            <Typography.Text type="secondary">
              {report?.completedTasks ?? stats.completed} of {total} tasks done
            </Typography.Text>
          </div>
        </div>
      )}
      {report?.mood > 0 && (
        <div className="myday-answer">
          <Typography.Text type="secondary">The day felt</Typography.Text>
          <div>
            {MOODS[report.mood - 1]} {MOOD_LABELS[report.mood - 1]}
          </div>
        </div>
      )}
      <ReviewAnswers report={report} />
      {tasks.length > 0 && <TaskTable tasks={tasks} compact onEdit={setEditing} />}
      {!total && !tasks.length && !hasWrittenReview(report) && <Empty description="Nothing recorded for this day" />}
      <TaskFormModal
        open={Boolean(editing)}
        task={editing}
        onCancel={() => setEditing(null)}
        onSubmit={(values) => {
          updateTask(editing.id, values);
          setEditing(null);
        }}
      />
    </Drawer>
  );
}
