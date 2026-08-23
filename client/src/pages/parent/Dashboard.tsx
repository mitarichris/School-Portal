import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import WelcomeBanner from '../../components/common/WelcomeBanner';
import PieChartCard from '../../components/common/PieChartCard';
import { useAuth } from '../../context/useAuth';
import { LayoutDashboard, Users, GraduationCap, BookOpen, AlertTriangle, RefreshCw, FileText, Eye } from 'lucide-react';
import DayOffsPanel from '../../components/common/DayOffsPanel';
import { isPassed } from '../../utils/competency';

interface ChildStats {
  marksCount: number;
  attendanceRate: number;
  disciplineCount: number;
  resultsCount: number;
  passedCount: number;
  failedCount: number;
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6 animate-pulse">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-slate-200 rounded-full" />
        <div className="space-y-2">
          <div className="h-4 bg-slate-200 rounded w-28" />
          <div className="h-3 bg-slate-200 rounded w-16" />
        </div>
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-4 bg-slate-200 rounded" />
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [childStats, setChildStats] = useState<Record<string, ChildStats>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    const children = user?.parent?.children || [];
    const statsMap: Record<string, ChildStats> = {};

      await Promise.all(
        children.map(async (child) => {
          try {
            const [marksRes, attendRes, discRes, resultsRes] = await Promise.all([
              api.get(`/marks/student/${child.id}`),
              api.get(`/attendance/student/${child.id}`),
              api.get(`/discipline/student/${child.id}`),
              api.get(`/students/${child.id}/results`),
            ]);

            const marks = marksRes.data?.marks || [];
            const attendance = attendRes.data?.records || [];
            const discipline = discRes.data?.records || [];
            const results = resultsRes.data?.results || [];

            const total = attendance.length;
            const present = attendance.filter((r: { status: string }) => r.status === 'PRESENT').length;

            statsMap[child.id] = {
              marksCount: marks.length,
              attendanceRate: total > 0 ? Math.round((present / total) * 100) : 0,
              disciplineCount: discipline.length,
              resultsCount: results.length,
              passedCount: results.filter((r: { status: string }) => isPassed(r.status as never)).length,
              failedCount: results.filter((r: { status: string }) => r.status !== 'PENDING' && !isPassed(r.status as never)).length,
            };
          } catch {
            statsMap[child.id] = { marksCount: 0, attendanceRate: 0, disciplineCount: 0, resultsCount: 0, passedCount: 0, failedCount: 0 };
          }
        })
      );

    setChildStats(statsMap);
  }, [user]);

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
        <PageHeader icon={LayoutDashboard} title="Parent Dashboard" subtitle="Your children's progress at a glance" />
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-700 mb-3">{error}</p>
          <button onClick={handleRetry} className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
            <RefreshCw size={16} /> Retry
          </button>
      </div>

      <DayOffsPanel />
    </div>
  );
}

  const children = user?.parent?.children || [];

  const competencyData = [
    {
      name: 'Competent',
      value: Object.values(childStats).reduce((sum, s) => sum + s.passedCount, 0),
      color: '#10b981',
    },
    {
      name: 'Not Yet Competent',
      value: Object.values(childStats).reduce((sum, s) => sum + s.failedCount, 0),
      color: '#ef4444',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader icon={LayoutDashboard} title="Parent Dashboard" subtitle="Your children's progress at a glance" />

      <WelcomeBanner
        subtitle={
          children.length === 1
            ? 'You have 1 child enrolled.'
            : `You have ${children.length} children enrolled.`
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: Math.max(children.length, 1) }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : children.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {children.map((child) => {
            const stats = childStats[child.id];
            return (
              <div key={child.id} className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-sky-100 rounded-full flex items-center justify-center shrink-0">
                    <GraduationCap size={20} className="text-sky-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-slate-900 truncate">
                      {child.userId && typeof child.userId === 'object' ? `${child.userId.firstName} ${child.userId.lastName}` : '-'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {child.level || 'No level'}
                      {child.departmentId && typeof child.departmentId === 'object' && child.departmentId.name
                        ? ` - ${child.departmentId.name}`
                        : ''}
                    </p>
                  </div>
                  <Link
                    to={`/parent/children?child=${child.id}`}
                    title={`View ${child.userId && typeof child.userId === 'object' ? `${child.userId.firstName}'s` : ''} full progress`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium hover:bg-sky-600 hover:text-white transition-colors shrink-0"
                  >
                    <Eye size={13} /> View
                  </Link>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1 text-slate-500">
                      <BookOpen size={14} /> Courses
                    </span>
                    <span className="font-medium">{stats?.marksCount ?? 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1 text-slate-500">
                      <FileText size={14} /> Results
                    </span>
                    <span className="font-medium">
                      {stats?.passedCount ?? 0} competent / {stats?.failedCount ?? 0} not yet competent
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1 text-slate-500">
                      <Users size={14} /> Attendance
                    </span>
                    <span className="font-medium">{stats?.attendanceRate ?? 0}%</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1 text-slate-500">
                      <AlertTriangle size={14} /> Discipline
                    </span>
                    <span className="font-medium">{stats?.disciplineCount ?? 0}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center">
          <Users size={48} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500">No children linked to your account.</p>
        </div>
      )}

      {!loading && children.length > 0 && (
        <PieChartCard title="Overall Results (All Children)" data={competencyData} loading={loading} />
      )}
    </div>
  );
}
