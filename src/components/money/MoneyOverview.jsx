import { lazy, Suspense } from 'react';
import { Button, Card, Col, Empty, Progress, Row, Space, Spin, theme, Typography } from 'antd';
import { AppstoreOutlined, PlusOutlined, RightOutlined } from '@ant-design/icons';
import { useAppData } from '../../context/AppDataContext';
import { useMoney } from '../../context/MoneyContext';
import useIsPhone from '../../hooks/useIsPhone';
import { fromKey } from '../../utils/date';
import { expensesByCategory, formatLKR, houseProgress, inMonth, totalsOf } from '../../utils/finance';
import EntryRow from './EntryRow';
import HouseArt from './HouseArt';
import MonthPicker from './MonthPicker';

const CategoryPie = lazy(() => import('./CategoryPie')); // the chart library is large

/** The month at a glance. */
export default function MoneyOverview({ month, onMonthChange, onAdd, onEdit, onDelete, onShow, onPeople, onCategories }) {
  const { today } = useAppData();
  const { entries, house, me, personOf } = useMoney();
  const isPhone = useIsPhone();
  const { token } = theme.useToken();
  const isDark = token.colorBgBase === '#000' || token.colorBgBase === '#000000';
  const current = inMonth(entries, month);
  const totals = totalsOf(current);
  const goal = houseProgress(house, entries, today);
  const categories = expensesByCategory(current);
  const used = totals.income > 0 ? Math.round(((totals.expenses + totals.savings) / totals.income) * 100) : null;
  const gap = isPhone ? 12 : 16;

  return (
    <Space direction="vertical" size={gap} style={{ width: '100%' }}>
      <div className="myday-money-top">
        <MonthPicker month={month} onChange={onMonthChange} />
        <Space>
          <Button onClick={onPeople} aria-label={`${personOf(me).name} is using this device. Switch person`}>
            <span aria-hidden="true">{personOf(me).icon}</span> {personOf(me).name}
          </Button>
          {!isPhone && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => onAdd('expense')}>
              Add
            </Button>
          )}
        </Space>
      </div>

      <section className="myday-balance">
        <span>Remaining balance</span>
        <strong className={totals.balance < 0 ? 'is-negative' : undefined}>{formatLKR(totals.balance)}</strong>
        {used != null && (
          <Progress percent={Math.min(100, used)} showInfo={false} strokeColor={used > 100 ? '#dc2626' : '#16a34a'} size="small" />
        )}
        <small>
          {used == null
            ? 'Add this month’s income to see how much is left'
            : used > 100
              ? 'More has gone out than came in'
              : `${100 - used}% of your income is left, after house savings`}
        </small>
        <div className="myday-balance-parts">
          <button type="button" onClick={() => onAdd('income')} aria-label={`Income ${formatLKR(totals.income)}. Add income`}>
            <small>💰 Income</small>
            <b>{formatLKR(totals.income)}</b>
          </button>
          <button type="button" onClick={() => onAdd('expense')} aria-label={`Expenses ${formatLKR(totals.expenses)}. Add expense`}>
            <small>🧾 Expenses</small>
            <b>{formatLKR(totals.expenses)}</b>
          </button>
          <button type="button" onClick={() => onAdd('saving')} aria-label={`House savings ${formatLKR(totals.savings)}. Add savings`}>
            <small>🏡 To house</small>
            <b>{formatLKR(totals.savings)}</b>
          </button>
        </div>
      </section>

      <button type="button" className="myday-house-card" onClick={() => onShow('house')}>
        <HouseArt percent={goal.percent} />
        <span className="myday-house-card-text">
          <small>Our Dream House</small>
          <b>{formatLKR(goal.saved)}</b>
          {goal.cost > 0 ? (
            <>
              <Progress percent={goal.percent} size="small" strokeColor="#16a34a" />
              <small>
                {goal.monthlyTarget > 0
                  ? `This month ${formatLKR(goal.savedThisMonth)} of ${formatLKR(goal.monthlyTarget)}`
                  : `of ${formatLKR(goal.cost)}`}
              </small>
            </>
          ) : (
            <small>Tap to set your goal</small>
          )}
        </span>
        <RightOutlined />
      </button>

      <Row gutter={[gap, gap]}>
        <Col xs={24} lg={12}>
          <Card
            title="Where the money went"
            extra={
              <Button type="link" onClick={() => onShow('report')}>
                Report
              </Button>
            }
            style={{ height: '100%' }}
          >
            {categories.length ? (
              <>
                <Suspense fallback={<Spin style={{ display: 'block', margin: '90px auto' }} />}>
                  <CategoryPie key={month} list={categories} isDark={isDark} />
                </Suspense>
                <Button type="link" icon={<AppstoreOutlined />} onClick={onCategories} style={{ paddingInline: 0 }}>
                  Edit categories
                </Button>
              </>
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={`No expenses in ${fromKey(`${month}-01`).format('MMMM')}`} />
            )}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title="Recent transactions"
            extra={
              <Button type="link" onClick={() => onShow('transactions')}>
                See all
              </Button>
            }
            style={{ height: '100%' }}
          >
            {current.length ? (
              current.slice(0, 6).map((e) => <EntryRow key={e.id} entry={e} onEdit={onEdit} onDelete={onDelete} showDate />)
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nothing recorded yet">
                <Button type="primary" icon={<PlusOutlined />} onClick={() => onAdd('expense')}>
                  Add the first one
                </Button>
              </Empty>
            )}
          </Card>
        </Col>
      </Row>
      <Typography.Text type="secondary" style={{ display: 'block', textAlign: 'center', fontSize: 12 }}>
        Remaining balance = income − expenses − house savings
      </Typography.Text>
    </Space>
  );
}
