import { lazy, Suspense, useState } from 'react';
import { Segmented, Spin } from 'antd';
import { CheckCircleFilled, LineChartOutlined, MoonOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { useAppData } from '../context/AppDataContext';
import { hasWrittenReview } from '../utils/productivity';
import TaskManager from '../components/TaskManager';
import DayEnd from '../components/DayEnd';

const ProgressView = lazy(() => import('../components/ProgressView')); // charts are heavy

const VIEWS = ['list', 'day-end', 'progress'];

/** Everything about tasks in one place: the list, the Day End questions and progress. */
export default function Tasks({ view, navigate }) {
  const { data, today } = useAppData();
  const [pickedDate, setPickedDate] = useState(null); // null follows today, also past midnight
  const [drafts, setDrafts] = useState({}); // unsaved Day End answers by date, kept while switching views
  const reviewDate = pickedDate || today;
  const current = VIEWS.includes(view) ? view : 'list';
  const show = (key) => navigate(key === 'list' ? 'tasks' : `tasks/${key}`);
  const pickDate = (date) => setPickedDate(date === today ? null : date);
  const reviewed = hasWrittenReview(data.reports[today]);

  return (
    <>
      <div className="myday-views">
        <Segmented
          block
          size="large"
          value={current}
          onChange={show}
          options={[
            { value: 'list', label: 'My tasks', icon: <UnorderedListOutlined /> },
            {
              value: 'day-end',
              label: 'Day End',
              icon: reviewed ? <CheckCircleFilled style={{ color: '#16a34a' }} /> : <MoonOutlined />,
            },
            { value: 'progress', label: 'Progress', icon: <LineChartOutlined /> },
          ]}
        />
      </div>
      <div key={current} className="myday-page">
        {current === 'list' && <TaskManager />}
        {current === 'day-end' && (
          <DayEnd
            key={reviewDate}
            date={reviewDate}
            onDateChange={pickDate}
            draft={drafts[reviewDate]}
            onDraft={(draft) => setDrafts((all) => ({ ...all, [reviewDate]: draft }))}
            onShowProgress={() => show('progress')}
          />
        )}
        {current === 'progress' && (
          <Suspense fallback={<Spin size="large" style={{ display: 'block', margin: '80px auto' }} />}>
            <ProgressView
              onReview={(date) => {
                pickDate(date);
                show('day-end');
              }}
            />
          </Suspense>
        )}
      </div>
    </>
  );
}
