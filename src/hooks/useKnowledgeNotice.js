import { useEffect } from 'react';
import { KNOWLEDGE_NOTICE_KEY } from '../constants';
import { useAppData } from '../context/AppDataContext';

/** Once a day, points to today's general knowledge. Can be turned off on that page. */
export default function useKnowledgeNotice(notification, isOpen, open) {
  const { today } = useAppData();

  useEffect(() => {
    const last = localStorage.getItem(KNOWLEDGE_NOTICE_KEY);
    if (last === 'off' || last === today) return;
    localStorage.setItem(KNOWLEDGE_NOTICE_KEY, today);
    if (isOpen) return;
    notification.open({
      key: 'knowledge',
      message: 'අද දවසේ දැනුම සූදානම් 📚',
      description: 'අලුත් කරුණු 7ක් සහ ප්‍රශ්න 10ක් ඔබ එනතුරු බලා සිටී. මෙය ඔබන්න.',
      duration: 8,
      style: { cursor: 'pointer' },
      onClick: () => {
        notification.destroy('knowledge');
        open();
      },
    });
    // Only a new day matters, not the page that is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today]);
}
