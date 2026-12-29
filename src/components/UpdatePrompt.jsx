import { useEffect, useSyncExternalStore } from 'react';
import { App, Button } from 'antd';
import { applyUpdate, getWaitingWorker, subscribePwa } from '../utils/pwa';

/** Offers a reload when a newer version of MyDay has been downloaded. */
export default function UpdatePrompt() {
  const { notification } = App.useApp();
  const waiting = useSyncExternalStore(subscribePwa, getWaitingWorker);

  useEffect(() => {
    if (!waiting) return;
    notification.info({
      key: 'myday-update',
      message: 'A new version of MyDay is ready',
      description: 'Save anything you are typing, then update. Your tasks and reports are kept.',
      duration: 0,
      placement: 'bottomRight',
      btn: (
        <Button type="primary" size="small" onClick={applyUpdate}>
          Update now
        </Button>
      ),
    });
  }, [waiting, notification]);

  return null;
}
