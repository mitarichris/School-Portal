import { useState, useEffect, useCallback } from 'react';
import api from '../../api/client';
import { LayoutDashboard, GraduationCap, UserCheck, BarChart3, BookOpen, RefreshCw } from 'lucide-react';
import type { StudentResultsPayload } from '../../types';
import { isPassed } from '../../utils/competency';
import PageHeader from '../../components/common/PageHeader';
import WelcomeBanner from '../../components/common/WelcomeBanner';
import PieChartCard from '../../components/common/PieChartCard';
import StatCard from '../../components/common/StatCard';

export default function Dashboard() {
  const [studentsCount, setStudentsCount] = useState(0);
  const [teachersCount, setTeachersCount] = useState(0);
  const [coursesCount, setCoursesCount] = useState(0);
  const [results, setResults] = useState<StudentResultsPayload[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    const [sRes, tRes, cRes, rRes] = await Promise.all([
      api.get('/students'),
      api.get('/teachers'),
      api.get('/courses'),
      api.get('/students/results'),
    ]);
    setStudentsCount(sRes.data.students?.length || 0);
    setTeachersCount(tRes.data.teachers?.length || 0);
    setCoursesCount(cRes.data.courses?.length || 0);
    setResults(rRes.data.students || []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await fetchData();
      } catch {
        if (!cancelled) setError('Failed to load dashboard data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [fetchData]);

  const handleRetry = async () => {
    setLoading(true);
    setError('');
    try {
      await fetchData();
    } catch {
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader icon={LayoutDashboard} title="Dean of Studies Dashboard" subtitle="Academic performance at a glance" />
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-700 mb-3">{error}</p>
          <button onClick={handleRetry} className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
            <RefreshCw size={16} /> Retry
          </button>
        </div>
      </div>
    );
  }

  const allResults = results.flatMap((s) => s.results);
  const statusCounts = {
    COMPETENT: allResults.filter((r) => r.status === 'COMPETENT').length,
    GOOD: allResults.filter((r) => r.status === 'GOOD').length,
    NOT_YET_COMPETENT: allResults.filter((r) => r.status === 'NOT_YET_COMPETENT').length,
    PENDING: allResults.filter((r) => r.status === 'PENDING').length,
  };
  const competencyData = [
    { name: 'Competent', value: statusCounts.COMPETENT, color: '#10b981' },
    { name: 'Good', value: statusCounts.GOOD, color: '#0ea5e9' },
    { name: 'Not Yet Competent', value: statusCounts.NOT_YET_COMPETENT, color: '#ef4444' },
    { name: 'Pending', value: statusCounts.PENDING, color: '#94a3b8' },
  ];
  const graded = allResults.filter((r) => r.status !== 'PENDING');
  const passed = allResults.filter((r) => isPassed(r.status));
  const passRate = graded.length > 0 ? Math.round((passed.length / graded.length) * 100) : 0;

  const topPerformers = [...results]
    .map((s) => {
      const gradedResults = s.results.filter((r) => r.status !== 'PENDING');
      const passedCount = s.results.filter((r) => isPassed(r.status)).length;
      return { student: s.student, passRate: gradedResults.length > 0 ? Math.round((passedCount / gradedResults.length) * 100) : 0 };
    })
    .filter((s) => s.passRate > 0)
    .sort((a, b) => b.passRate - a.passRate)
    .slice(0, 5);

  const stats = [
    { label: 'Students', value: studentsCount, icon: GraduationCap, to: '/dos/students' },
    { label: 'Teachers', value: teachersCount, icon: UserCheck, to: '/dos/teachers' },
    { label: 'Courses', value: coursesCount, icon: BookOpen, to: '/dos/teachers' },
    { label: 'Competency Rate', value: `${passRate}%`, icon: BarChart3, to: '/dos/report-cards' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader icon={LayoutDashboard} title="Dean of Studies Dashboard" subtitle="Academic performance at a glance" />

      <WelcomeBanner subtitle="Track the academic health of your school." />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm p-6 animate-pulse">
                <div className="h-3 bg-slate-200 rounded w-20" />
                <div className="h-6 bg-slate-200 rounded w-12 mt-2" />
              </div>
            ))
          : stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
      </div>

      <PieChartCard title="Results by Competency Status" data={competencyData} loading={loading} />

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">Top Performers</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Student</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Level</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Trade</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Competency Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {topPerformers.map((s) => (
                <tr key={s.student.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">{s.student.name || '-'}</td>
                  <td className="p-4 text-sm text-slate-600">{s.student.level || '-'}</td>
                  <td className="p-4 text-sm text-slate-600">{s.student.trade || '-'}</td>
                  <td className="p-4 text-sm text-emerald-600">{s.passRate}%</td>
                </tr>
              ))}
              {topPerformers.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-sm text-slate-500">No graded results yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
