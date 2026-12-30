import { BookOpen, CalendarDays } from 'lucide-react';
import TabbedPage from '../../components/common/TabbedPage';
import type { TabItem } from '../../components/common/TabbedPage';
import { useLanguage } from '../../context/LanguageContext';
import Courses from './Courses';
import TeacherTimetable from './Timetable';

export default function CoursesTimetableHub() {
  const { t } = useLanguage();
  const tabs: TabItem[] = [
    {
      key: 'courses',
      label: t('nav.myCourses'),
      icon: BookOpen,
      content: () => <Courses embedded />,
    },
    {
      key: 'timetable',
      label: t('nav.myTimetable'),
      icon: CalendarDays,
      content: () => <TeacherTimetable embedded />,
    },
  ];

  return (
    <TabbedPage
      icon={BookOpen}
      title={t('nav.coursesAndTimetable')}
      subtitle={(key) => key === 'timetable' ? 'Your weekly schedule' : 'Manage the courses you teach'}
      tabs={tabs}
    />
  );
}
