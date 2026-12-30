import { useState } from 'react';
import { Button, Card, Col, Collapse, DatePicker, Empty, Form, Modal, Progress, Row, Space, Statistic, Typography } from 'antd';
import { EditOutlined, PlusOutlined } from '@ant-design/icons';
import { useAppData } from '../../context/AppDataContext';
import { useMoney } from '../../context/MoneyContext';
import useIsPhone from '../../hooks/useIsPhone';
import { DATE_FORMAT, fromKey } from '../../utils/date';
import { formatLKR, houseProgress, iconFor, savingsByPerson } from '../../utils/finance';
import EntryRow from './EntryRow';
import HouseArt from './HouseArt';
import { AmountInput } from './TransactionForm';

function GoalForm({ house, onClose }) {
  const { saveSettings } = useMoney();
  const { today } = useAppData();
  const isPhone = useIsPhone();
  const [form] = Form.useForm();

  const save = ({ cost, alreadySaved, monthlyTarget, targetDate }) => {
    saveSettings({
      house: {
        cost,
        alreadySaved: alreadySaved || 0,
        monthlyTarget: monthlyTarget || 0,
        targetDate: targetDate ? targetDate.endOf('month').format(DATE_FORMAT) : null,
      },
    });
    onClose();
  };

  return (
    <Modal open title="Our house goal" okText="Save goal" onOk={form.submit} onCancel={onClose}>
      <Form
        form={form}
        layout="vertical"
        requiredMark="optional"
        onFinish={save}
        initialValues={{
          cost: house.cost || null,
          alreadySaved: house.alreadySaved || null,
          monthlyTarget: house.monthlyTarget || null,
          targetDate: house.targetDate ? fromKey(house.targetDate) : null,
        }}
      >
        <Form.Item
          name="cost"
          label="Total estimated cost"
          rules={[
            { required: true, message: 'Enter an estimate. You can change it later.' },
            { type: 'number', min: 1, message: 'Enter more than zero' },
          ]}
        >
          <AmountInput />
        </Form.Item>
        <Form.Item name="monthlyTarget" label="Monthly savings target">
          <AmountInput />
        </Form.Item>
        <Form.Item name="alreadySaved" label="Saved before using MyDay" extra="Leave out anything you add as a contribution, so it isn’t counted twice.">
          <AmountInput />
        </Form.Item>
        <Form.Item name="targetDate" label="Finish by">
          <DatePicker
            picker="month"
            size="large"
            format="MMMM YYYY"
            inputReadOnly={isPhone}
            disabledDate={(d) => d.format('YYYY-MM') < today.slice(0, 7)}
            style={{ width: '100%' }}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}

/** One sentence about the pace, from whichever goals are set. */
function outlook(goal, today) {
  if (goal.isDone) return 'You did it! The full amount is saved. 🎉';
  if (goal.targetDate && goal.targetDate <= today) return 'The finish date has passed. Set a new one to see what you need each month.';
  if (goal.neededPerMonth) {
    const by = fromKey(goal.targetDate).format('MMMM YYYY');
    const isEnough = goal.monthlyTarget >= goal.neededPerMonth;
    return `To finish by ${by}, save about ${formatLKR(goal.neededPerMonth)} a month.${
      goal.monthlyTarget > 0 ? (isEnough ? ' Your target covers it. 👍' : ` That is above your target of ${formatLKR(goal.monthlyTarget)}.`) : ''
    }`;
  }
  if (goal.finishMonth) {
    return `Saving ${formatLKR(goal.monthlyTarget)} a month, you would finish around ${fromKey(goal.finishMonth).format('MMMM YYYY')}.`;
  }
  return 'Set a monthly target to see when you could finish.';
}

/** A person or a category with what was saved in total. Opens to show the details. */
function TotalRow({ icon, name, total, entries }) {
  return (
    <span className="myday-contributor">
      <span className="myday-entry-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="myday-entry-text">
        <b>{name}</b>
        <small>
          {entries.length} contribution{entries.length === 1 ? '' : 's'}
        </small>
      </span>
      <span className="myday-entry-amount is-saving">{formatLKR(total)}</span>
    </span>
  );
}

/** Our Dream House: the goal, the progress, and the savings by person and category. */
export default function DreamHouse({ onAdd, onEdit, onDelete }) {
  const { today } = useAppData();
  const { house, entries, personOf, categories } = useMoney();
  const isPhone = useIsPhone();
  const [editing, setEditing] = useState(false);
  const goal = houseProgress(house, entries, today);
  const gap = isPhone ? 12 : 16;

  return (
    <Space direction="vertical" size={gap} style={{ width: '100%' }}>
      <section className="myday-dream">
        <HouseArt percent={goal.percent} />
        <div className="myday-dream-text">
          <Typography.Title level={3}>Our Dream House</Typography.Title>
          {goal.cost > 0 ? (
            <>
              <div className="myday-dream-percent">{goal.percent}%</div>
              <Progress percent={goal.percent} showInfo={false} strokeColor="#16a34a" size={{ height: 12 }} />
              <p>{outlook(goal, today)}</p>
            </>
          ) : (
            <p>How much might your house cost? A rough estimate is enough to begin.</p>
          )}
          <Space wrap>
            {goal.cost > 0 && (
              <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => onAdd('saving')}>
                Add savings
              </Button>
            )}
            <Button size="large" type={goal.cost > 0 ? 'default' : 'primary'} icon={<EditOutlined />} onClick={() => setEditing(true)}>
              {goal.cost > 0 ? 'Edit goal' : 'Set our goal'}
            </Button>
          </Space>
        </div>
      </section>

      <Row gutter={[12, 12]}>
        {[
          ['Estimated cost', goal.cost ? formatLKR(goal.cost) : '—'],
          ['Saved so far', formatLKR(goal.saved)],
          ['Still to save', goal.cost ? formatLKR(goal.remaining) : '—'],
          ['Finish by', goal.targetDate ? fromKey(goal.targetDate).format('MMM YYYY') : 'Not set'],
        ].map(([title, value]) => (
          <Col key={title} xs={12} md={6}>
            <Card className="myday-stat">
              <Statistic title={title} value={value} />
            </Card>
          </Col>
        ))}
      </Row>

      {goal.monthlyTarget > 0 && (
        <Card title={`${fromKey(today).format('MMMM')} target`}>
          <Progress percent={goal.monthPercent} strokeColor="#16a34a" />
          <Typography.Text type="secondary">
            {formatLKR(goal.savedThisMonth)} of {formatLKR(goal.monthlyTarget)}
            {goal.leftThisMonth > 0 ? ` · ${formatLKR(goal.leftThisMonth)} to go` : ' · Reached! 🎉'}
          </Typography.Text>
        </Card>
      )}

      <Card title="Contributions">
        <Collapse
          ghost
          expandIconPosition="end"
          className="myday-contributors"
          items={savingsByPerson(goal.contributions).map((p) => ({
            key: p.person,
            label: <TotalRow icon={personOf(p.person).icon} name={personOf(p.person).name} {...p} />,
            children: (
              <Collapse
                ghost
                expandIconPosition="end"
                items={p.categories.map((c) => ({
                  key: c.category,
                  label: <TotalRow icon={iconFor({ type: 'saving', category: c.category }, categories)} name={c.category} {...c} />,
                  children: c.entries.map((e) => (
                    <EntryRow key={e.id} entry={e} onEdit={onEdit} onDelete={onDelete} showDate showPerson={false} />
                  )),
                }))}
              />
            ),
          }))}
        />
        {!goal.contributions.length && (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Every rupee counts. Add your first contribution.">
            <Button icon={<PlusOutlined />} onClick={() => onAdd('saving')}>
              Add savings
            </Button>
          </Empty>
        )}
        {goal.alreadySaved > 0 && (
          <div className="myday-entry-day">
            <span>Saved before using MyDay</span>
            <span>{formatLKR(goal.alreadySaved)}</span>
          </div>
        )}
      </Card>
      {editing && <GoalForm house={goal} onClose={() => setEditing(false)} />}
    </Space>
  );
}
