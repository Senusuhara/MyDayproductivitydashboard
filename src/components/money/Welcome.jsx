import { Card, Typography } from 'antd';
import { useAppData } from '../../context/AppDataContext';
import { useMoney } from '../../context/MoneyContext';
import PeopleForm from './PeopleForm';
import PersonPicker from './PersonPicker';

/** Before the first use: who shares the money, and who is using this device. */
export default function Welcome() {
  const { data } = useAppData();
  const { status, me, chooseMe, saveSettings } = useMoney();
  const isNew = status === 'new';
  return (
    <Card className="myday-dayend">
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 54, lineHeight: 1.2 }}>{isNew ? '🏡' : '👋'}</div>
        <Typography.Title level={3} style={{ margin: '8px 0 4px' }}>
          {isNew ? 'Who shares the money?' : 'Who is using this device?'}
        </Typography.Title>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 24 }}>
          {isNew
            ? 'Enter both names. Tap a picture to change it.'
            : 'What you add here gets your name. You can switch any time.'}
        </Typography.Paragraph>
      </div>
      {isNew ? (
        <PeopleForm
          people={{
            a: { name: data.preferences.userName?.trim().slice(0, 20) || 'Me', icon: '👩' },
            b: { name: 'Husband', icon: '👨' },
          }}
          submitText="Continue"
          onSubmit={(people) => saveSettings({ people })}
        />
      ) : (
        <PersonPicker large value={me} onChange={chooseMe} />
      )}
    </Card>
  );
}
