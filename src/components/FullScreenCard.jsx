import { Card } from 'antd';

/** Centred card on the green background, used by the lock and sign-in screens. */
export default function FullScreenCard({ children }) {
  return (
    <div className="myday-fullscreen">
      <Card style={{ width: '100%', maxWidth: 400, margin: 'auto', textAlign: 'center' }} styles={{ body: { padding: 32 } }}>
        <img src="./favicon.svg" alt="" width={52} height={52} style={{ borderRadius: 12 }} />
        {children}
      </Card>
    </div>
  );
}
