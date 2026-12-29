import { Button, Form, Input } from 'antd';

const AVATARS = ['👩', '👨', '👩🏽', '👨🏽', '👸', '🤴', '🦋', '🦁', '🌸', '🐼'];

function AvatarInput({ id, value, onChange }) {
  const next = AVATARS[(AVATARS.indexOf(value) + 1) % AVATARS.length];
  return (
    <button id={id} type="button" className="myday-avatar" aria-label="Change picture" onClick={() => onChange(next)}>
      {value}
    </button>
  );
}

/** Names and pictures of the two people. Tap a picture for the next one. */
export default function PeopleForm({ people, submitText, onSubmit }) {
  return (
    <Form layout="vertical" requiredMark={false} initialValues={people} onFinish={onSubmit}>
      {['a', 'b'].map((id) => (
        <div key={id} className="myday-person-row">
          <Form.Item name={[id, 'icon']}>
            <AvatarInput />
          </Form.Item>
          <Form.Item
            name={[id, 'name']}
            normalize={(v) => v.trimStart()}
            dependencies={id === 'b' ? [['a', 'name']] : undefined}
            rules={[
              { required: true, message: 'Enter a name' },
              ({ getFieldValue }) => ({
                validator: (_, v) =>
                  id === 'b' && v && v.trim().toLowerCase() === getFieldValue(['a', 'name'])?.trim().toLowerCase()
                    ? Promise.reject(new Error('Use two different names'))
                    : Promise.resolve(),
              }),
            ]}
          >
            <Input size="large" maxLength={20} aria-label={id === 'a' ? 'First name' : 'Second name'} />
          </Form.Item>
        </div>
      ))}
      <Button type="primary" htmlType="submit" size="large" block>
        {submitText}
      </Button>
    </Form>
  );
}
