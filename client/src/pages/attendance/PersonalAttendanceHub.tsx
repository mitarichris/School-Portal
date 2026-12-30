import { CalendarCheck, CalendarDays, CalendarOff } from 'lucide-react';
import TabbedPage from '../../components/common/TabbedPage';
import type { TabItem } from '../../components/common/TabbedPage';
import { useLanguage } from '../../context/LanguageContext';
import StaffSelfAttendance from '../dos/StaffAttendance';
import MyTimesheet from './Timesheet';
import LeaveRequest from './LeaveRequest';

interface Props {
  /** DOS groups Request Leave with My Attendance and My Timesheet */
  includeLeave?: boolean;
}

export default function PersonalAttendanceHub({ includeLeave = false }: Props) {
  const { t } = useLanguage();
  const tabs: TabItem[] = [
    {
      key: 'attendance',
      label: t('nav.myAttendance'),
      icon: CalendarCheck,
      content: () => <StaffSelfAttendance embedded />,
    },
    {
      key: 'timesheet',
      label: t('nav.myTimesheet'),
      icon: CalendarDays,
      content: () => <MyTimesheet embedded />,
    },
  ];

  if (includeLeave) {
    tabs.push({
      key: 'leave',
      label: t('nav.requestLeave'),
      icon: CalendarOff,
      content: () => <LeaveRequest embedded />,
    });
  }

  return (
    <TabbedPage
      icon={CalendarCheck}
      title={t(includeLeave ? 'nav.myAttendanceAndLeave' : 'nav.myAttendance')}
      subtitle={t('dashboard.overview')}
      tabs={tabs}
    />
  );
}
