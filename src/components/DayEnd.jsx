import { useState } from 'react';
import { App, Button, Card, Checkbox, DatePicker, Input, Progress, Space, Typography } from 'antd';
import { ArrowLeftOutlined, CheckOutlined, EditOutlined, LineChartOutlined } from '@ant-design/icons';
import { useAppData, useTasksFor } from '../context/AppDataContext';
import { buildReportStats, hasWrittenReview, scoreColor, scoreLabel } from '../utils/productivity';
import dayjs, { DATE_FORMAT, fromKey, prettyDate } from '../utils/date';
import { MOODS, MOOD_LABELS } from '../constants';
import celebrate from '../utils/celebrate';
import useIsPhone from '../hooks/useIsPhone';
import ReviewAnswers from './ReviewAnswers';

const QUESTIONS = ['How did the day feel?', 'What went well?', 'What is your top focus for tomorrow?'];
const LAST = QUESTIONS.length - 1;

/** Tappable task names that fill in an answer. */
function Suggestions({ label, tasks, onPick }) {
  if (!tasks.length) return null;
  return (
    <div className="myday-suggestions">
      <Typography.Text type="secondary">{label}</Typography.Text>
      {tasks.slice(0, 6).map((t) => (
        <Button key={t.id} shape="round" size="small" onClick={() => onPick(t.title)}>
          {t.title}
        </Button>
      ))}
    </div>
  );
}

/** Three questions to close the day, one at a time. Every answer is optional. */
export default function DayEnd({ date, onDateChange, draft, onDraft, onShowProgress }) {
  const { data, today, saveReport, addTask, moveTasks } = useAppData();
  const { message } = App.useApp();
  const isPhone = useIsPhone();
  const dayTasks = useTasksFor(date);
  const existing = data.reports[date];
  const reviewed = hasWrittenReview(existing);
  const [step, setStep] = useState(reviewed && !draft ? LAST + 1 : 0);

  const answers = {
    mood: existing?.mood || 0,
    wins: existing?.wins || '',
    tomorrowFocus: existing?.tomorrowFocus || '',
    planIt: false,
    ...draft,
  };
  const set = (changes) => onDraft({ ...draft, ...changes });
  const focus = answers.tomorrowFocus.trim();
  const isEmpty = !answers.mood && !answers.wins.trim() && !focus;

  // Today's figures are live; a past day keeps its frozen snapshot.
  const stats =
    date === today || !existing
      ? buildReportStats(data.tasks, date)
      : { totalTasks: existing.totalTasks, completedTasks: existing.completedTasks, score: existing.score };

  const pickMood = (mood) => {
    set({ mood });
    setTimeout(() => setStep((s) => (s === 0 ? 1 : s)), 350);
  };

  const save = () => {
    let saved = stats;
    if (date === today && answers.planIt && focus) {
      const tomorrow = fromKey(today).add(1, 'day').format(DATE_FORMAT);
      const pending = dayTasks.find((t) => !t.completed && t.title === focus);
      if (pending) {
        moveTasks([pending.id], tomorrow);
        // It no longer counts for today, so the saved score matches what the app shows.
        saved = buildReportStats(data.tasks.filter((t) => t.id !== pending.id), date);
      } else if (!data.tasks.some((t) => t.date === tomorrow && t.title === focus)) {
        addTask({ title: focus, priority: 'high', date: tomorrow });
      }
    }
    saveReport(date, { mood: answers.mood, wins: answers.wins.trim(), tomorrowFocus: focus, ...saved });
    onDraft(undefined);
    setStep(LAST + 1);
    if (date === today && !reviewed) celebrate();
    message.success('Day End saved');
  };

  const picker = (
    <DatePicker
      value={dayjs(date)}
      allowClear={false}
      inputReadOnly={isPhone}
      format={(d) => (d.format(DATE_FORMAT) === today ? 'Today' : d.format('ddd, D MMM'))}
      disabledDate={(d) => d.format(DATE_FORMAT) > today}
      onChange={(d) => onDateChange(d.format(DATE_FORMAT))}
      style={{ width: 140 }}
      aria-label="Day to review"
    />
  );

  if (step > LAST) {
    return (
      <Card className="myday-dayend" title={prettyDate(date)} extra={picker}>
        <div className="myday-dayend-done">
          <Progress
            type="circle"
            size={110}
            percent={stats.score ?? 0}
            strokeColor={scoreColor(stats.score)}
            format={() => <span className="myday-dayend-face">{answers.mood ? MOODS[answers.mood - 1] : '✓'}</span>}
          />
          <Typography.Title level={4} style={{ margin: '12px 0 0' }}>
            {date === today ? 'That’s your day wrapped up' : 'Reviewed'}
          </Typography.Title>
          <Typography.Text type="secondary">
            {stats.totalTasks
              ? `${stats.completedTasks} of ${stats.totalTasks} tasks · ${scoreLabel(stats.score).text}`
              : 'No tasks that day'}
          </Typography.Text>
        </div>
        <ReviewAnswers report={existing} />
        <Space wrap style={{ marginTop: 16 }}>
          <Button icon={<EditOutlined />} onClick={() => setStep(0)}>
            Edit answers
          </Button>
          <Button type="primary" icon={<LineChartOutlined />} onClick={onShowProgress}>
            See my progress
          </Button>
        </Space>
      </Card>
    );
  }

  return (
    <Card
      className="myday-dayend"
      title={
        <div className="myday-steps" role="group" aria-label="Questions">
          {QUESTIONS.map((q, i) => (
            <button
              key={q}
              type="button"
              aria-label={`Question ${i + 1} of ${QUESTIONS.length}`}
              aria-current={i === step ? 'step' : undefined}
              className={i <= step ? 'is-on' : undefined}
              onClick={() => setStep(i)}
            />
          ))}
        </div>
      }
      extra={picker}
    >
      <div key={step} className="myday-question">
        <Typography.Text type="secondary">
          {step + 1} of {QUESTIONS.length}
        </Typography.Text>
        <Typography.Title level={3} style={{ margin: '2px 0 18px' }}>
          {QUESTIONS[step]}
        </Typography.Title>

        {step === 0 && (
          <div className="myday-moods" role="group" aria-label={QUESTIONS[0]}>
            {MOODS.map((face, i) => (
              <button
                key={face}
                type="button"
                className={answers.mood === i + 1 ? 'is-selected' : undefined}
                aria-pressed={answers.mood === i + 1}
                onClick={() => pickMood(i + 1)}
              >
                <span aria-hidden="true">{face}</span>
                <small>{MOOD_LABELS[i]}</small>
              </button>
            ))}
          </div>
        )}

        {step === 1 && (
          <>
            <Input.TextArea
              autoSize={{ minRows: 3, maxRows: 8 }}
              maxLength={2000}
              value={answers.wins}
              aria-label={QUESTIONS[1]}
              placeholder="Even something small counts"
              onChange={(e) => set({ wins: e.target.value })}
            />
            <Suggestions
              label="You finished:"
              tasks={dayTasks.filter((t) => t.completed && !answers.wins.includes(t.title))}
              onPick={(title) => set({ wins: answers.wins.trim() ? `${answers.wins.trim()}, ${title}` : title })}
            />
          </>
        )}

        {step === 2 && (
          <>
            <Input
              size="large"
              maxLength={200}
              value={answers.tomorrowFocus}
              aria-label={QUESTIONS[2]}
              placeholder="The one thing that matters most"
              onChange={(e) => set({ tomorrowFocus: e.target.value })}
              onPressEnter={() => !isEmpty && save()}
            />
            <Suggestions
              label="Still open:"
              tasks={dayTasks.filter((t) => !t.completed && t.title !== focus)}
              onPick={(title) => set({ tomorrowFocus: title })}
            />
            {date === today && (
              <Checkbox
                checked={answers.planIt}
                disabled={!focus}
                onChange={(e) => set({ planIt: e.target.checked })}
                style={{ marginTop: 16 }}
              >
                Put this in tomorrow’s tasks
              </Checkbox>
            )}
          </>
        )}
      </div>

      <div className="myday-dayend-nav">
        <Button
          type="text"
          size="large"
          icon={<ArrowLeftOutlined />}
          onClick={() => setStep(step - 1)}
          style={{ visibility: step ? 'visible' : 'hidden' }}
        >
          Back
        </Button>
        {step < LAST ? (
          <Button size="large" type={step === 0 && !answers.mood ? 'default' : 'primary'} onClick={() => setStep(step + 1)}>
            {step === 0 && !answers.mood ? 'Skip' : 'Next'}
          </Button>
        ) : (
          <Button size="large" type="primary" icon={<CheckOutlined />} disabled={isEmpty} onClick={save}>
            Finish my day
          </Button>
        )}
      </div>
    </Card>
  );
}
