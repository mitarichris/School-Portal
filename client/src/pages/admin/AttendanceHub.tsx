import { CalendarCheck, CalendarDays, CalendarOff, QrCode, UserCheck } from 'lucide-react';
import TabbedPage from '../../components/common/TabbedPage';
import type { TabItem } from '../../components/common/TabbedPage';
import { useLanguage } from '../../context/LanguageContext';
import AdminStaffAttendance from './StaffAttendance';
import AdminTimesheet from './Timesheet';
import AttendanceQr from './AttendanceQr';
import AdminLeaveRequests from './LeaveRequests';

export default function AttendanceHub() {
  const { t } = useLanguage();
  const tabs: TabItem[] = [
    {
      key: 'staff',
      label: t('nav.staffAttendance'),
      icon: UserCheck,
      content: () => <AdminStaffAttendance embedded />,
    },
    {
      key: 'timesheets',
      label: t('nav.timesheets'),
      icon: CalendarDays,
      content: () => <AdminTimesheet embedded />,
    },
    {
      key: 'qr',
      label: t('nav.attendanceQr'),
      icon: QrCode,
      content: () => <AttendanceQr embedded />,
    },
    {
      key: 'leave-requests',
      label: t('nav.leaveRequests'),
      icon: CalendarOff,
      content: () => <AdminLeaveRequests embedded />,
    },
  ];

  return (
    <TabbedPage
      icon={CalendarCheck}
      title={t('nav.attendance')}
      subtitle={(key) => {
        switch (key) {
          case 'timesheets': return 'Monthly QR attendance totals, days and journal';
          case 'qr': return 'Display at the school entrance for staff and teachers to scan';
          case 'leave-requests': return 'Review, approve or reject staff and teacher leave requests';
          default: return 'Daily staff and teacher attendance overview';
        }
      }}
      tabs={tabs}
    />
  );
}
