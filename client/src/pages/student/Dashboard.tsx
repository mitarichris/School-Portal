import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import WelcomeBanner from '../../components/common/WelcomeBanner';
import PieChartCard from '../../components/common/PieChartCard';
import StatCard from '../../components/common/StatCard';
import { useAuth } from '../../context/useAuth';
import {
  LayoutDashboard, BookOpen, ClipboardList, CalendarCheck, RefreshCw,
  CalendarDays, BookMarked, FileText, CheckCircle2, Clock, ChevronRight,
} from 'lucide-react';
import type { Assignment, Submission, Exam, ExamSubmission, TimetableEntry, Note, StudentResult } from '../../types';

interface EnrichedEnrollment {
  courseId?: string;
  course?: { id: string };
  notesCount: number;
  assignmentsCount: number;
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIMETABLE_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const courseLabel = (c: unknown): string => {
  if (c && typeof c === 'object') {
    const o = c as { code?: string; name?: string };
    return [o.code, o.name].filter(Boolean).join(' - ');
  }
  return '';
};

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

function SectionCard({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl shadow-sm flex flex-col">
      <div className="p-5 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Icon size={18} className="text-slate-500" />
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        </div>
      </div>
      <div className="p-5 flex-1">{children}</div>
    </div>
  );
}

function EmptyRow({ text }: { text: string }) {
  return <p className="text-sm text-slate-400 py-2">{text}</p>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [enrollmentCount, setEnrollmentCount] = useState(0);
  const [assignmentCount, setAssignmentCount] = useState(0);
  const [attendanceRate, setAttendanceRate] = useState(0);
  const [perfCounts, setPerfCounts] = useState({ competent: 0, good: 0, notYet: 0, pending: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [todayEntries, setTodayEntries] = useState<TimetableEntry[]>([]);
  const [upcomingAssignments, setUpcomingAssignments] = useState<Assignment[]>([]);
  const [submissionMap, setSubmissionMap] = useState<Record<string, Submission>>({});
  const [upcomingExams, setUpcomingExams] = useState<Exam[]>([]);
  const [examSubmissionMap, setExamSubmissionMap] = useState<Record<string, ExamSubmission>>({});
  const [recentNotes, setRecentNotes] = useState<Note[]>([]);

  const fetchData = useCallback(async () => {
    const studentId = user?.student?.id;

    const safe = async <T,>(p: Promise<{ data: T }>, fallback: T): Promise<T> => {
      try {
        return (await p).data;
      } catch {
        return fallback;
      }
    };

    const [ttRes, aRes, eRes, nRes] = await Promise.all([
      safe(api.get('/timetables/student/me'), { timetables: [] as TimetableEntry[] }),
      safe(api.get('/assignments'), { assignments: [] as Assignment[] }),
      safe(api.get('/exams'), { exams: [] as Exam[] }),
      safe(api.get('/notes'), { notes: [] as Note[] }),
    ]);

    const dayName = DAY_NAMES[new Date().getDay()];
    const entries = ttRes.timetables || [];
    setTodayEntries(entries.filter((e) => e.day === dayName).sort((a, b) => a.startTime.localeCompare(b.startTime)));
    setRecentNotes([...(nRes.notes || [])]
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
      .slice(0, 4));

    const subs: Record<string, Submission> = {};
    const examSubs: Record<string, ExamSubmission> = {};

    if (studentId) {
      const [enrollRes, attendRes, resultsRes, studentRes] = await Promise.all([
        api.get(`/enrollments/student/${studentId}`),
        api.get(`/attendance/student/${studentId}`),
        safe(api.get(`/students/${studentId}/results`), { results: [] as StudentResult[] }),
        safe(api.get(`/students/${studentId}`), { student: { submissions: [], examSubmissions: [] } }),
      ]);

      const enrollments: EnrichedEnrollment[] = enrollRes.data?.enrollments || [];
      setEnrollmentCount(enrollments.length);

      const attendanceRecords = attendRes.data?.records || [];
      const total = attendanceRecords.length;
      const present = attendanceRecords.filter((r: { status: string }) => r.status === 'PRESENT').length;
      setAttendanceRate(total > 0 ? Math.round((present / total) * 100) : 0);

      const resultList: StudentResult[] = resultsRes.results || [];
      const gradedList = resultList.filter((r) => r.status !== 'PENDING');
      setPerfCounts({
        competent: gradedList.filter((r) => r.status === 'COMPETENT').length,
        good: gradedList.filter((r) => r.status === 'GOOD').length,
        notYet: gradedList.filter((r) => r.status === 'NOT_YET_COMPETENT').length,
        pending: resultList.length - gradedList.length,
      });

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

      for (const sub of (studentRes.student?.submissions || []) as Submission[]) {
        const ref = sub.assignmentId as unknown;
        if (ref && typeof ref === 'object' && (ref as { id?: string }).id) {
          subs[(ref as { id: string }).id] = sub;
        }
      }
      for (const sub of (studentRes.student?.examSubmissions || []) as ExamSubmission[]) {
        const ref = sub.examId as unknown;
        if (ref && typeof ref === 'object' && (ref as { id?: string }).id) {
          examSubs[(ref as { id: string }).id] = sub;
        }
      }
    }
    setSubmissionMap(subs);
    setExamSubmissionMap(examSubs);

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const upcomingA = [...(aRes.assignments || [])]
      .filter((a) => a.dueDate ? new Date(a.dueDate).getTime() >= startOfToday.getTime() : false)
      .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
      .slice(0, 5);
    setUpcomingAssignments(upcomingA);

    const upcomingE = [...(eRes.exams || [])]
      .filter((e) => e.examDate ? new Date(e.examDate).getTime() >= startOfToday.getTime() : false)
      .sort((a, b) => new Date(a.examDate!).getTime() - new Date(b.examDate!).getTime())
      .slice(0, 5);
    setUpcomingExams(upcomingE);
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
        <PageHeader icon={LayoutDashboard} title="Dashboard" subtitle="Your learning at a glance" />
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
  const todayLabel = TIMETABLE_DAYS.includes(DAY_NAMES[new Date().getDay()]) ? DAY_NAMES[new Date().getDay()] : null;

  const stats = [
    { label: 'Enrolled Courses', value: enrollmentCount, icon: BookOpen, to: '/student/courses' },
    { label: 'Assignments', value: assignmentCount, icon: ClipboardList, to: '/student/courses?tab=assignments' },
    { label: 'Attendance Rate', value: `${attendanceRate}%`, icon: CalendarCheck, to: '/student/attendance' },
  ];

  const performanceData = [
    { name: 'Competent', value: perfCounts.competent, color: '#10b981' },
    { name: 'Good', value: perfCounts.good, color: '#3b82f6' },
    { name: 'Not Yet Competent', value: perfCounts.notYet, color: '#ef4444' },
    { name: 'Pending', value: perfCounts.pending, color: '#94a3b8' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader icon={LayoutDashboard} title="Dashboard" subtitle="Your learning at a glance" />

      <WelcomeBanner
        subtitle={
          student?.level
            ? `You are in ${student.level}${
                student.departmentId && typeof student.departmentId === 'object' && student.departmentId.name
                  ? ` - ${student.departmentId.name}`
                  : ''
              }. Keep up the great work!`
            : 'Here is an overview of your learning today.'
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loading
          ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
          : stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
      </div>

      {!loading && (
        <PieChartCard title="My Performance" data={performanceData} loading={loading} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard title={`Today's Classes${todayLabel ? ` (${todayLabel})` : ''}`} icon={CalendarDays}>
          {todayEntries.length === 0 ? (
            <EmptyRow text={todayLabel ? 'No classes scheduled for today.' : 'No classes on weekends.'} />
          ) : (
            <ul className="space-y-3">
              {todayEntries.map((entry) => (
                <li key={entry.id} className="flex items-center gap-3 pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-sky-50 text-sky-700 text-xs font-medium whitespace-nowrap">
                    <Clock size={12} /> {entry.startTime} - {entry.endTime}
                  </span>
                  <span className="text-sm font-medium text-slate-900 truncate">
                    {courseLabel(entry.courseId)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Upcoming Assignments" icon={ClipboardList}>
          {upcomingAssignments.length === 0 ? (
            <EmptyRow text="No upcoming assignment deadlines." />
          ) : (
            <ul className="space-y-3">
              {upcomingAssignments.map((a) => {
                const submitted = !!(a.id && submissionMap[a.id]);
                return (
                  <li key={a.id} className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{a.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {courseLabel(a.courseId)} · Due {a.dueDate ? new Date(a.dueDate).toLocaleDateString() : '-'}
                      </p>
                    </div>
                    {submitted ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium whitespace-nowrap">
                        <CheckCircle2 size={12} /> Submitted
                      </span>
                    ) : (
                      <Link to="/student/courses?tab=assignments" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 whitespace-nowrap">
                        Submit <ChevronRight size={12} />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Upcoming Exams" icon={BookMarked}>
          {upcomingExams.length === 0 ? (
            <EmptyRow text="No exams scheduled." />
          ) : (
            <ul className="space-y-3">
              {upcomingExams.map((e) => {
                const submitted = !!(e.id && examSubmissionMap[e.id]);
                return (
                  <li key={e.id} className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{e.title || courseLabel(e.courseId)}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {courseLabel(e.courseId)}{e.type ? ` · ${e.type}` : ''} · {e.examDate ? new Date(e.examDate).toLocaleDateString() : '-'}
                      </p>
                    </div>
                    {submitted ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium whitespace-nowrap">
                        <CheckCircle2 size={12} /> Done
                      </span>
                    ) : (
                      <Link to="/student/courses?tab=exams" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 whitespace-nowrap">
                        Open <ChevronRight size={12} />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Recent Notes" icon={FileText}>
          {recentNotes.length === 0 ? (
            <EmptyRow text="No notes shared yet." />
          ) : (
            <ul className="space-y-3">
              {recentNotes.map((note) => (
                <li key={note.id} className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{note.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {courseLabel(note.courseId)} · {note.createdAt ? new Date(note.createdAt).toLocaleDateString() : ''}
                    </p>
                  </div>
                  {note.fileUrl ? (
                    <a href={note.fileUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 whitespace-nowrap">
                      View
                    </a>
                  ) : (
                    <Link to="/student/courses?tab=notes" className="text-sky-600 hover:text-sky-800 text-xs font-medium whitespace-nowrap">
                      Open tab
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
