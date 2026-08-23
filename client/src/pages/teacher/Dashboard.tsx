import { useState, useEffect, useCallback } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { LayoutDashboard, BookOpen, Users, FileText, ClipboardList, BookMarked, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import WelcomeBanner from '../../components/common/WelcomeBanner';
import PieChartCard from '../../components/common/PieChartCard';
import StatCard from '../../components/common/StatCard';
import type { Course, Note, Assignment } from '../../types';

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
  const [studentCount, setStudentCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const courseIdOf = (x: string | Course | undefined | null): string => {
    if (!x) return '';
    if (typeof x === 'string') return x;
    const obj = x as unknown as { id?: string; _id?: { toString(): string } };
    return obj.id || obj._id?.toString?.() || '';
  };

  const fetchData = useCallback(async () => {
    const id = user?.teacher?.id;
    if (!id) return;
    const cRes = await api.get(`/courses/teacher/${id}`);
    const coursesData: Course[] = cRes.data?.courses || [];
    setCourses(coursesData);

    const studentResults = await Promise.all(
      coursesData.map(async (c) => {
        try {
          const res = await api.get(`/courses/${c.id}/students`);
          return res.data?.students || [];
        } catch {
          return [];
        }
      })
    );
    const studentIds = new Set<string>();
    studentResults.forEach((list) => (list as { id: string }[]).forEach((s) => studentIds.add(s.id)));
    setStudentCount(studentIds.size);

    const courseIds = new Set(coursesData.map((c) => c.id));
    const [nRes, aRes] = await Promise.all([
      api.get('/notes'),
      api.get('/assignments'),
    ]);
    const notesData: Note[] = nRes.data?.notes || [];
    const assignmentsData: Assignment[] = aRes.data?.assignments || [];

    setNotes(notesData.filter((n) => courseIds.has(courseIdOf(n.courseId))));
    setAssignments(assignmentsData.filter((a) => courseIds.has(courseIdOf(a.courseId))));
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
        <PageHeader icon={LayoutDashboard} title="Teacher Dashboard" subtitle="Your teaching activity at a glance" />
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-700 mb-3">{error}</p>
          <button onClick={handleRetry} className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
            <RefreshCw size={16} /> Retry
          </button>
        </div>
      </div>
    );
  }

  const totalExams = courses.reduce((sum, c) => sum + (c._count?.exams || 0), 0);

  const stats = [
    { label: 'Total Courses', value: courses.length, icon: BookOpen, to: '/teacher/courses' },
    { label: 'Total Students', value: studentCount, icon: Users, to: '/teacher/courses?students=open' },
    { label: 'Total Notes', value: notes.length, icon: FileText, to: '/teacher/courses?tab=notes' },
    { label: 'Total Assignments', value: assignments.length, icon: ClipboardList, to: '/teacher/courses?tab=assignments' },
    { label: 'Total Exams', value: totalExams, icon: BookMarked, to: '/teacher/courses?tab=exams' },
  ];

  const contentData = [
    { name: 'Notes', value: notes.length, color: '#0ea5e9' },
    { name: 'Assignments', value: assignments.length, color: '#f59e0b' },
    { name: 'Exams', value: totalExams, color: '#8b5cf6' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader icon={LayoutDashboard} title="Teacher Dashboard" subtitle="Your teaching activity at a glance" />

      <WelcomeBanner
        subtitle={
          courses.length === 1 ? 'You are teaching 1 course.' : `You are teaching ${courses.length} courses.`
        }
      />

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
        {loading
          ? Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
          : stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PieChartCard title="My Teaching Materials" data={contentData} loading={loading} />
      </div>
    </div>
  );
}
