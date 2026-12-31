import { useState } from 'react';
import { App, Switch, Typography } from 'antd';
import { useAccount } from '../../context/AccountContext';
import { enableMorningPush, loadMorningPush, pushSupported, setMorningKnowledge } from '../../utils/morningPush';
import { isIOS, isStandalone } from '../../utils/pwa';

/** Adds today's knowledge to the morning notification, which also works when MyDay is closed. */
export default function KnowledgePush() {
  const { status, saveDevice } = useAccount();
  const { message } = App.useApp();
  const [push, setPush] = useState(loadMorningPush);
  const [busy, setBusy] = useState(false);

  let blocker = null;
  if (status !== 'ready') blocker = 'මේ සඳහා ගිණුමට පිවිසිය යුතු ය.';
  else if (isIOS() && !isStandalone()) blocker = 'iPhone හි මෙය ක්‍රියා කරන්නේ Home Screen එකට එක් කළ MyDay තුළ පමණි.';
  else if (!pushSupported()) blocker = 'මෙම බ්‍රව්සරය දැනුම්දීම් සඳහා සහාය නොදක්වයි.';

  const toggle = async (on) => {
    setBusy(true);
    try {
      if (on && !loadMorningPush()) await enableMorningPush(7, saveDevice);
      setPush(await setMorningKnowledge(on, saveDevice));
    } catch {
      message.error('දැනුම්දීම සක්‍රිය කළ නොහැකි විය. උපාංගයේ Notifications අවසර පරීක්ෂා කරන්න.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <label className="gk-row gk-between" style={{ marginTop: 12 }}>
      <span>
        උදෑසන දුරකථනයට දැනුම්දීමක් එවන්න
        <br />
        <Typography.Text type="secondary">
          {blocker || 'MyDay වසා තිබුණ ද ලැබේ. උදෑසන උපුටනය (Morning quote) ද සමඟ සක්‍රිය වේ.'}
        </Typography.Text>
      </span>
      <Switch checked={Boolean(push?.knowledge)} loading={busy} disabled={Boolean(blocker)} onChange={toggle} />
    </label>
  );
}
