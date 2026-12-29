import { useEffect, useRef } from 'react';
import { useAppData } from '../context/AppDataContext';
import { hasWrittenReview } from '../utils/productivity';
import { now } from '../utils/date';

const KEY = 'day-end';

/**
 * Shows an Ant Design notification once per day (per browser session) when the
 * review-reminder hour has passed and today's review has not been written yet. Goes away once Day End is open.
 */
export default function useReviewReminder(notification, isOpen, openReview) {
  const { data, today } = useAppData();
  const { reviewReminders, reviewReminderHour } = data.preferences;
  const hasReview = hasWrittenReview(data.reports[today]);
  const openRef = useRef(openReview);
  openRef.current = openReview;

  useEffect(() => {
    if (isOpen || hasReview) notification.destroy(KEY);
    if (!reviewReminders || hasReview || isOpen) return undefined;
    const flag = `myday:reminded:${today}`;
    const check = () => {
      if (sessionStorage.getItem(flag)) return;
      if (now().hour() < reviewReminderHour) return;
      sessionStorage.setItem(flag, '1');
      notification.info({
        key: KEY,
        message: 'Time for your Day End',
        description: 'Three quick questions to close today and set up tomorrow.',
        duration: 0,
        placement: 'bottomRight',
        onClick: () => {
          openRef.current();
        },
        style: { cursor: 'pointer' },
      });
    };
    check();
    const id = setInterval(check, 60 * 1000);
    return () => clearInterval(id);
  }, [notification, today, reviewReminders, reviewReminderHour, hasReview, isOpen]);
}
