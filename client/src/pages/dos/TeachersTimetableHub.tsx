import { CalendarCheck, UserCheck } from 'lucide-react';
import TabbedPage from '../../components/common/TabbedPage';
import type { TabItem } from '../../components/common/TabbedPage';
import { useLanguage } from '../../context/LanguageContext';
import Teachers from './Teachers';
import DosTimetable from './Timetable';

export default function TeachersTimetableHub() {
  const { t } = useLanguage();
  const tabs: TabItem[] = [
    {
      key: 'teachers',
      label: t('nav.teachers'),
      icon: UserCheck,
      content: () => <Teachers embedded />,
    },
    {
      key: 'timetable',
      label: t('nav.timetableTeacher'),
      icon: CalendarCheck,
      content: () => <DosTimetable />,
    },
  ];

  return (
    <TabbedPage
      icon={UserCheck}
      title={t('nav.teachersAndTimetable')}
      subtitle={t('dashboard.overview')}
      tabs={tabs}
    />
  );
}
