import { useState, useEffect, useCallback } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { LayoutDashboard, BookOpen, Users, FileText, ClipboardList, RefreshCw } from 'lucide-react';
import type { Course, Note, Assignment } from '../../types';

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
  const [courses, setCourses] = useState<Course[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    const id = user?.teacher?.id;
    if (!id) return;
    const courseIds = new Set<string>();
    const [cRes] = await Promise.all([
      api.get(`/courses/teacher/${id}`),
    ]);
    const coursesData: Course[] = cRes.data?.courses || [];
    coursesData.forEach((c) => courseIds.add(c.id));
    setCourses(coursesData);

    const [nRes, aRes] = await Promise.all([
      api.get('/notes'),
      api.get('/assignments'),
    ]);
    const notesData: Note[] = nRes.data?.notes || [];
    const assignmentsData: Assignment[] = aRes.data?.assignments || [];
    setNotes(notesData.filter((n) => courseIds.has(String(n.courseId))));
    setAssignments(assignmentsData.filter((a) => courseIds.has(String(a.courseId))));
  }, [user]);

  const teacherId = user?.teacher?.id;
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!teacherId) {
        if (!cancelled) setLoading(false);
        return;
      }
      try {
        await fetchData();
      } catch {
        if (!cancelled) setError('Failed to load dashboard data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [teacherId, fetchData]);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    fetchData().catch(() => setError('Failed to load dashboard data')).finally(() => setLoading(false));
  };

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <LayoutDashboard className="text-indigo-600" size={28} />
          <h1 className="text-2xl font-bold text-slate-900">Teacher Dashboard</h1>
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

  const totalStudents = courses.reduce((sum, c) => sum + (c._count?.enrollments || 0), 0);

  const stats = [
    { label: 'Total Courses', value: courses.length, icon: BookOpen, color: 'bg-blue-500' },
    { label: 'Total Students', value: totalStudents, icon: Users, color: 'bg-emerald-500' },
    { label: 'Total Notes', value: notes.length, icon: FileText, color: 'bg-purple-500' },
    { label: 'Total Assignments', value: assignments.length, icon: ClipboardList, color: 'bg-amber-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <LayoutDashboard className="text-indigo-600" size={28} />
        <h1 className="text-2xl font-bold text-slate-900">Teacher Dashboard</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
          : stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
      </div>

      <div className="bg-white rounded-xl shadow-sm">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <BookOpen size={20} className="text-slate-500" />
            <h2 className="text-xl font-semibold text-slate-900">My Courses</h2>
          </div>
        </div>
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-10 bg-slate-200 rounded" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Name</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Code</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Subject</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Students</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {courses.map((course) => (
                  <tr key={course.id} className="hover:bg-slate-50">
                    <td className="p-4 text-sm font-medium text-slate-900">{course.name}</td>
                    <td className="p-4 text-sm text-slate-600">{course.code}</td>
                    <td className="p-4 text-sm text-slate-600">{course.subject?.name || '-'}</td>
                    <td className="p-4 text-sm text-slate-600">{course._count?.enrollments ?? 0}</td>
                  </tr>
                ))}
                {courses.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-4 text-center text-sm text-slate-500">No courses assigned</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
