import { Card, Col, Empty, Progress, Row, Segmented, Space, Tag, Typography } from 'antd';
import { useAppData } from '../../context/AppDataContext';
import { useMoney } from '../../context/MoneyContext';
import useIsPhone from '../../hooks/useIsPhone';
import { fromKey, shortDate } from '../../utils/date';
import {
  changePercent,
  comparisonEntries,
  expensesByCategory,
  expensesByNeed,
  formatLKR,
  iconFor,
  inMonth,
  NEEDS,
  previousMonth,
  suggestionsFor,
  totalsOf,
  worthASecondLook,
} from '../../utils/finance';
import MonthPicker from './MonthPicker';

const LOOK_AT = 6;

/** Change against last month. More income is good, more spending is not. */
function Change({ now, before, moreIsGood }) {
  const change = changePercent(now, before);
  if (change == null) return <Typography.Text type="secondary">{now ? 'nothing to compare yet' : ' '}</Typography.Text>;
  if (change === 0) return <Typography.Text type="secondary">about the same</Typography.Text>;
  return (
    <span className={change > 0 === moreIsGood ? 'is-better' : 'is-worse'}>
      {change > 0 ? '▲' : '▼'} {Math.abs(change)}%
    </span>
  );
}

/** One month explained: totals, where it went, and what could change. */
export default function MonthlyReport({ month, onMonthChange, onEdit }) {
  const { today } = useAppData();
  const { entries, house, saveEntry, personOf, categories: known } = useMoney();
  const isPhone = useIsPhone();
  const current = inMonth(entries, month);
  const before = comparisonEntries(entries, month, today);
  const totals = totalsOf(current);
  const past = totalsOf(before);
  const categories = expensesByCategory(current);
  const pastByCategory = Object.fromEntries(expensesByCategory(before).map((c) => [c.category, c.total]));
  const byNeed = expensesByNeed(current);
  const look = worthASecondLook(current);
  const tips = suggestionsFor({ entries, month, today, house, categories: known });
  const lastMonth = fromKey(`${previousMonth(month)}-01`).format('MMMM');
  const isRunning = today.startsWith(month);
  const gap = isPhone ? 12 : 16;

  const rows = [
    ['Income', totals.income, past.income, true],
    ['Expenses', totals.expenses, past.expenses, false],
    ['House savings', totals.savings, past.savings, true],
  ];

  return (
    <Space direction="vertical" size={gap} style={{ width: '100%' }}>
      <div className="myday-money-top">
        <MonthPicker month={month} onChange={onMonthChange} />
      </div>
      {!current.length ? (
        <Card>
          <Empty description="Nothing recorded for this month" />
        </Card>
      ) : (
        <>
          <Row gutter={[12, 12]}>
            {rows.map(([title, now, then, moreIsGood]) => (
              <Col key={title} xs={12} md={6}>
                <Card className="myday-stat myday-report-stat">
                  <small>{title}</small>
                  <b>{formatLKR(now)}</b>
                  <Change now={now} before={then} moreIsGood={moreIsGood} />
                </Card>
              </Col>
            ))}
            <Col xs={12} md={6}>
              <Card className="myday-stat myday-report-stat">
                <small>Remaining balance</small>
                <b>{formatLKR(totals.balance)}</b>
                <Typography.Text type="secondary">
                  {before.length ? `was ${formatLKR(past.balance)}` : ' '}
                </Typography.Text>
              </Card>
            </Col>
          </Row>
          {before.length > 0 && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Compared with {isRunning ? `the same days of ${lastMonth}` : lastMonth}.
            </Typography.Text>
          )}

          {tips.length > 0 && (
            <Card title="Ideas to save more">
              {tips.map((t) => (
                <div key={t.text} className={`myday-tip is-${t.tone}`}>
                  <span aria-hidden="true">{t.icon}</span>
                  <span>{t.text}</span>
                </div>
              ))}
            </Card>
          )}

          <Row gutter={[gap, gap]}>
            <Col xs={24} lg={12}>
              <Card title="Expenses by category" style={{ height: '100%' }}>
                {categories.map((c, i) => (
                  <div key={c.category} className="myday-spend">
                    <span aria-hidden="true">{iconFor({ type: 'expense', category: c.category }, known)}</span>
                    <div>
                      <div>
                        <span>
                          {c.category} {i === 0 && categories.length > 1 && <Tag color="orange">Highest</Tag>}
                        </span>
                        <b>{formatLKR(c.total)}</b>
                      </div>
                      <Progress percent={c.share} status="normal" size="small" strokeColor={i < 3 ? '#f59e0b' : '#4ade80'} />
                      {pastByCategory[c.category] > 0 && (
                        <small>
                          <Change now={c.total} before={pastByCategory[c.category]} moreIsGood={false} /> from{' '}
                          {formatLKR(pastByCategory[c.category])}
                        </small>
                      )}
                    </div>
                  </div>
                ))}
                {!categories.length && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No expenses" />}
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card title="Was it needed?" style={{ height: '100%' }}>
                {totals.expenses > 0 && (
                  <div className="myday-needs" aria-hidden="true">
                    {Object.entries(NEEDS).map(
                      ([key, n]) => byNeed[key] > 0 && <i key={key} style={{ flexGrow: byNeed[key], background: n.color }} />,
                    )}
                  </div>
                )}
                {Object.entries(NEEDS).map(([key, n]) => (
                  <div key={key} className="myday-need">
                    <i style={{ background: n.color }} />
                    <span>{n.label}</span>
                    <b>{formatLKR(byNeed[key])}</b>
                  </div>
                ))}
                {look.length > 0 && (
                  <>
                    <Typography.Title level={5} style={{ margin: '18px 0 2px' }}>
                      Worth a second look
                    </Typography.Title>
                    <Typography.Text type="secondary">Would you buy it again? Your answer updates the report.</Typography.Text>
                    {look.slice(0, LOOK_AT).map((e) => (
                      <div key={e.id} className="myday-look">
                        <button type="button" onClick={() => onEdit(e)}>
                          <span>
                            {iconFor(e, known)} {e.note || e.category}
                            <small>
                              {shortDate(e.date)} · {personOf(e.person).name}
                            </small>
                          </span>
                          <b>{formatLKR(e.amount)}</b>
                        </button>
                        <Segmented
                          block
                          size="small"
                          value={e.need}
                          onChange={(need) => saveEntry({ ...e, need }, e)}
                          options={Object.entries(NEEDS).map(([value, n]) => ({ value, label: n.label }))}
                        />
                      </div>
                    ))}
                  </>
                )}
              </Card>
            </Col>
          </Row>
        </>
      )}
    </Space>
  );
}
