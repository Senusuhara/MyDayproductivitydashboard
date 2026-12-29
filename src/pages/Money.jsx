import { useState } from 'react';
import { Alert, App, Button, Card, Result, Segmented, Spin } from 'antd';
import { CloudOutlined, HomeOutlined, PieChartOutlined, PlusOutlined, UnorderedListOutlined, WalletOutlined } from '@ant-design/icons';
import { useAccount } from '../context/AccountContext';
import { useAppData } from '../context/AppDataContext';
import { MoneyProvider, useMoney } from '../context/MoneyContext';
import useIsPhone from '../hooks/useIsPhone';
import { formatLKR } from '../utils/finance';
import celebrate from '../utils/celebrate';
import CategoryDialog from '../components/money/CategoryDialog';
import DreamHouse from '../components/money/DreamHouse';
import MoneyOverview from '../components/money/MoneyOverview';
import MoneySettings from '../components/money/MoneySettings';
import MonthlyReport from '../components/money/MonthlyReport';
import Transactions from '../components/money/Transactions';
import TransactionForm from '../components/money/TransactionForm';
import Welcome from '../components/money/Welcome';

const VIEWS = {
  overview: { label: 'Overview', icon: <WalletOutlined />, component: MoneyOverview },
  transactions: { label: 'Activity', icon: <UnorderedListOutlined />, component: Transactions },
  house: { label: 'House', icon: <HomeOutlined />, component: DreamHouse },
  report: { label: 'Report', icon: <PieChartOutlined />, component: MonthlyReport },
};

function MoneyViews({ view, navigate }) {
  const { status, error, me, saveEntry, deleteEntry } = useMoney();
  const { today } = useAppData();
  const { message } = App.useApp();
  const isPhone = useIsPhone();
  const [form, setForm] = useState({ open: false, entry: null, type: 'expense' });
  const [dialog, setDialog] = useState(null); // 'people' | 'categories'
  const [pickedMonth, setPickedMonth] = useState(null); // null follows the current month

  if (status === 'error') {
    return (
      <Alert
        type="error"
        showIcon
        message="Your money could not be opened"
        description={error}
        action={<Button onClick={() => window.location.reload()}>Try again</Button>}
      />
    );
  }
  if (status === 'loading') return <Spin size="large" style={{ display: 'block', margin: '80px auto' }} />;
  if (status === 'new' || !me) return <Welcome />;

  const current = VIEWS[view] ? view : 'overview';
  const View = VIEWS[current].component;
  const show = (key) => navigate(key === 'overview' ? 'money' : `money/${key}`);
  const add = (type = 'expense') => setForm({ open: true, entry: null, type });
  const close = () => setForm((f) => ({ ...f, open: false }));

  const save = (entry, previous) => {
    saveEntry(entry, previous);
    close();
    if (previous) message.success('Changes saved');
    else if (entry.type === 'saving') {
      celebrate();
      message.success(`${formatLKR(entry.amount)} closer to your house! 🏡`);
    } else message.success(entry.type === 'income' ? 'Income added' : 'Expense added');
  };

  const remove = (entry) => {
    deleteEntry(entry);
    close();
    const key = `removed-${entry.id}`;
    message.open({
      key,
      type: 'success',
      duration: 6,
      content: (
        <>
          Deleted{' '}
          <Button
            type="link"
            size="small"
            onClick={() => {
              saveEntry(entry);
              message.destroy(key);
            }}
          >
            Undo
          </Button>
        </>
      ),
    });
  };

  const month = pickedMonth || today.slice(0, 7);
  return (
    <div className="myday-money">
      <div className="myday-views myday-views-wide">
        <Segmented
          block
          size={isPhone ? 'middle' : 'large'}
          value={current}
          onChange={show}
          options={Object.entries(VIEWS).map(([value, v]) => ({ value, label: v.label, icon: isPhone ? undefined : v.icon }))}
        />
      </div>
      <div key={current} className="myday-page">
        <View
          month={month}
          onMonthChange={(m) => setPickedMonth(m === today.slice(0, 7) ? null : m)}
          onAdd={add}
          onEdit={(entry) => setForm({ open: true, entry, type: entry.type })}
          onDelete={remove}
          onShow={show}
          onPeople={() => setDialog('people')}
          onCategories={() => setDialog('categories')}
        />
      </div>
      {isPhone && current !== 'house' && (
        <button
          type="button"
          className="myday-fab"
          aria-label="Add transaction"
          onClick={() => add()}
        >
          <PlusOutlined />
        </button>
      )}
      <TransactionForm {...form} onCancel={close} onSubmit={save} onDelete={remove} />
      <MoneySettings open={dialog === 'people'} onClose={() => setDialog(null)} onCategories={() => setDialog('categories')} />
      <CategoryDialog open={dialog === 'categories'} onClose={() => setDialog(null)} />
    </div>
  );
}

/** Income, expenses and house savings of the two people who share this account. */
export default function Money(props) {
  const { status, switchToAccount } = useAccount();
  if (status !== 'ready') {
    return (
      <Card>
        <Result
          icon={<span style={{ fontSize: 56 }}>👩‍❤️‍👨</span>}
          title="Sign in to manage money together"
          subTitle="Both of you sign in with the same email, so you see the same figures on every device."
          extra={
            status === 'local' && (
              <Button type="primary" size="large" icon={<CloudOutlined />} onClick={switchToAccount}>
                Sign in or create account
              </Button>
            )
          }
        />
      </Card>
    );
  }
  return (
    <MoneyProvider>
      <MoneyViews {...props} />
    </MoneyProvider>
  );
}
