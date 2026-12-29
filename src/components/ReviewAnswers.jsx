import { Typography } from 'antd';

// Challenges and lessons are no longer asked, but older reviews still have them.
const FIELDS = [
  ['wins', 'What went well'],
  ['challenges', 'Challenges'],
  ['lessons', 'Lessons learned'],
  ['tomorrowFocus', 'Focus for the next day'],
];

/** The written answers saved for a day. */
export default function ReviewAnswers({ report }) {
  return FIELDS.filter(([key]) => report?.[key]).map(([key, label]) => (
    <div key={key} className="myday-answer">
      <Typography.Text type="secondary">{label}</Typography.Text>
      <div>{report[key]}</div>
    </div>
  ));
}
