import { Alert, Button } from 'antd';
import { useAccount } from '../context/AccountContext';
import { disableMorningPush } from '../utils/morningPush';

/** Set only in the build for the old address (see .github/workflows/deploy.yml). */
const NEW_ADDRESS = import.meta.env.VITE_NEW_ADDRESS;

/** Tells people at the old address where MyDay is now. */
export default function MovedNotice() {
  const { status } = useAccount();
  if (!NEW_ADDRESS) return null;
  return (
    <Alert
      type="warning"
      showIcon
      style={{ marginBottom: 16 }}
      message="MyDay has moved"
      description={
        <>
          <p style={{ margin: '0 0 10px' }}>
            {status === 'local' || status === 'off'
              ? 'Your data is only on this device. Save a copy with Settings → Export JSON, and import it at the new address.'
              : 'Open the new address, sign in with the same email, and install it from Settings. Your data is already there. Then delete this old app.'}
          </p>
          <Button
            type="primary"
            href={NEW_ADDRESS}
            target="_blank"
            rel="noreferrer"
            onClick={() => disableMorningPush().catch(() => {})} // or the quote would arrive twice
          >
            Open the new MyDay
          </Button>
        </>
      }
    />
  );
}
