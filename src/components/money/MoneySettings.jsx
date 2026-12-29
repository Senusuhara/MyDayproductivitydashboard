import { App, Button, Modal, Typography } from 'antd';
import { AppstoreOutlined } from '@ant-design/icons';
import { useMoney } from '../../context/MoneyContext';
import PeopleForm from './PeopleForm';
import PersonPicker from './PersonPicker';

/** Switch person, change names, or go to the categories. */
export default function MoneySettings({ open, onClose, onCategories }) {
  const { me, people, chooseMe, personOf, saveSettings } = useMoney();
  const { message } = App.useApp();
  return (
    <Modal title="Who is using this device?" open={open} onCancel={onClose} footer={null} destroyOnHidden>
      <PersonPicker
        large
        value={me}
        onChange={(id) => {
          chooseMe(id);
          onClose();
          message.success(`Hi ${personOf(id).name}!`);
        }}
      />
      <Typography.Title level={5} style={{ marginTop: 24 }}>
        Names and pictures
      </Typography.Title>
      <PeopleForm
        people={Object.fromEntries(people.map(({ id, name, icon }) => [id, { name, icon }]))}
        submitText="Save names"
        onSubmit={(changed) => {
          saveSettings({ people: changed });
          message.success('Names saved');
        }}
      />
      <Button block size="large" icon={<AppstoreOutlined />} onClick={onCategories} style={{ marginTop: 12 }}>
        Edit categories
      </Button>
    </Modal>
  );
}
