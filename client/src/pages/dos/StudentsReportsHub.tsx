import { BarChart3, GraduationCap } from 'lucide-react';
import TabbedPage from '../../components/common/TabbedPage';
import type { TabItem } from '../../components/common/TabbedPage';
import { useLanguage } from '../../context/LanguageContext';
import Students from './Students';
import ReportCards from './ReportCards';

export default function StudentsReportsHub() {
  const { t } = useLanguage();
  const tabs: TabItem[] = [
    {
      key: 'students',
      label: t('nav.students'),
      icon: GraduationCap,
      content: () => <Students embedded />,
    },
    {
      key: 'report-cards',
      label: t('nav.reportCards'),
      icon: BarChart3,
      content: () => <ReportCards embedded />,
    },
  ];

  return (
    <TabbedPage
      icon={GraduationCap}
      title={t('nav.studentsAndReports')}
      subtitle={t('dashboard.overview')}
      tabs={tabs}
    />
  );
}
