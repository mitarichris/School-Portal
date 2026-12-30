import { CalendarCheck, CalendarDays } from 'lucide-react';
import TabbedPage from '../../components/common/TabbedPage';
import type { TabItem } from '../../components/common/TabbedPage';
import { useLanguage } from '../../context/LanguageContext';
import Attendance from './Attendance';
import MyTimesheet from '../attendance/Timesheet';

export default function AttendanceTimesheetHub() {
  const { t } = useLanguage();
  const tabs: TabItem[] = [
    {
      key: 'attendance',
      label: t('nav.attendance'),
      icon: CalendarCheck,
      content: () => <Attendance embedded />,
    },
    {
      key: 'timesheet',
      label: t('nav.myTimesheet'),
      icon: CalendarDays,
      content: () => <MyTimesheet embedded />,
    },
  ];

  return (
    <TabbedPage
      icon={CalendarCheck}
      title={t('nav.attendanceAndTimesheet')}
      subtitle={(key) => key === 'timesheet' ? 'Monthly attendance recorded from school QR scans' : 'Mark attendance & review past records'}
      tabs={tabs}
    />
  );
}
