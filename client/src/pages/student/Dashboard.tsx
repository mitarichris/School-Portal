import { useState, useEffect, useCallback } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { LayoutDashboard, BookOpen, ClipboardList, CalendarCheck, Megaphone, RefreshCw } from 'lucide-react';
import type { Announcement } from '../../types';

interface EnrichedEnrollment {
  courseId?: string;
  course?: { id: string };
  notesCount: number;
  assignmentsCount: number;
}

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number | string; icon: React.ElementType; color: string }) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6 flex items-center gap-4">
      <div className={`w-12 h-12 ${color} rounded-lg flex items-center justify-center shrink-0`}>
        <Icon size={24} className="text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6 flex items-center gap-4 animate-pulse">
      <div className="w-12 h-12 bg-slate-200 rounded-lg" />
      <div className="space-y-2 flex-1">
        <div className="h-3 bg-slate-200 rounded w-20" />
        <div className="h-6 bg-slate-200 rounded w-12" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [enrollmentCount, setEnrollmentCount] = useState(0);
  const [assignmentCount, setAssignmentCount] = useState(0);
  const [attendanceRate, setAttendanceRate] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    const [anonRes] = await Promise.all([
      api.get('/announcements'),
    ]);
    setAnnouncements(anonRes.data?.announcements || []);

    const studentId = user?.student?.id;
    if (studentId) {
      const [enrollRes, attendRes] = await Promise.all([
        api.get(`/enrollments/student/${studentId}`),
        api.get(`/attendance/student/${studentId}`),
      ]);

      const enrollments: EnrichedEnrollment[] = enrollRes.data?.enrollments || [];
      setEnrollmentCount(enrollments.length);

      const attendanceRecords = attendRes.data?.records || [];
      const total = attendanceRecords.length;
      const present = attendanceRecords.filter((r: { status: string }) => r.status === 'PRESENT').length;
      setAttendanceRate(total > 0 ? Math.round((present / total) * 100) : 0);

      const courseIds = enrollments
        .map((e) => e.courseId || e.course?.id)
        .filter(Boolean) as string[];

      const results = await Promise.all(
        courseIds.map((cid) => api.get(`/assignments/course/${cid}`).catch(() => ({ data: { assignments: [] } })))
      );
      const totalAssignments = results.reduce((sum: number, r: { data?: { assignments?: unknown[] } }) => {
        const list = r.data?.assignments || [];
        return sum + list.length;
      }, 0);
      setAssignmentCount(totalAssignments);
    }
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
        <div className="flex items-center gap-3">
          <LayoutDashboard className="text-indigo-600" size={28} />
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-700 mb-3">{error}</p>
          <button onClick={handleRetry} className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
            <RefreshCw size={16} /> Retry
          </button>
        </div>
      </div>
    );
  }

  const student = user?.student;
  const fullName = `${user?.firstName} ${user?.lastName}`;

  const stats = [
    { label: 'Enrolled Courses', value: enrollmentCount, icon: BookOpen, color: 'bg-blue-500' },
    { label: 'Assignments', value: assignmentCount, icon: ClipboardList, color: 'bg-amber-500' },
    { label: 'Attendance Rate', value: `${attendanceRate}%`, icon: CalendarCheck, color: 'bg-emerald-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <LayoutDashboard className="text-indigo-600" size={28} />
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
      </div>

      {!loading && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-semibold text-slate-900">
            Welcome back, {fullName}!
          </h2>
          {student && (
            <div className="mt-2 text-slate-500 text-sm space-y-1">
              {student.class && <p>Class: {student.class.name}{student.class.section ? ` - ${student.class.section}` : ''}</p>}
              {student.phone && <p>Phone: {student.phone}</p>}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loading
          ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
          : stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
      </div>

      <div className="bg-white rounded-xl shadow-sm">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Megaphone size={20} className="text-slate-500" />
            <h2 className="text-xl font-semibold text-slate-900">Recent Announcements</h2>
          </div>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="space-y-4 animate-pulse">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-full" />
                </div>
              ))}
            </div>
          ) : announcements.length === 0 ? (
            <p className="text-slate-500 text-sm">No announcements</p>
          ) : (
            <ul className="space-y-4">
              {announcements.slice(0, 5).map((ann) => (
                <li key={ann.id} className="pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                  <h3 className="font-medium text-slate-900">{ann.title}</h3>
                  <p className="text-sm text-slate-600 mt-1">{ann.content}</p>
                  <p className="text-xs text-slate-400 mt-1">{new Date(ann.createdAt).toLocaleDateString()}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
