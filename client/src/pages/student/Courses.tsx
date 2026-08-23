import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import StudentNotes from './Notes';
import StudentAssignments from './Assignments';
import StudentExams from './Exams';
import { BookOpen, Book, FileText, ClipboardList, BookMarked, ChevronRight, GraduationCap, Building2 } from 'lucide-react';
import type { Course } from '../../types';

const TABS = [
  { key: 'courses', label: 'Courses', icon: BookOpen },
  { key: 'notes', label: 'Notes', icon: FileText },
  { key: 'assignments', label: 'Assignments', icon: ClipboardList },
  { key: 'exams', label: 'Exams', icon: BookMarked },
] as const;

type TabKey = (typeof TABS)[number]['key'];

const SUBTITLES: Record<TabKey, string> = {
  courses: 'Courses you are enrolled in',
  notes: 'Notes shared by your teachers',
  assignments: 'Work due for your courses',
  exams: 'Upcoming & past exams',
};

const teacherName = (course: Course): string => {
  const teacher = course.teacherId && typeof course.teacherId === 'object' ? course.teacherId : course.teacher;
  if (!teacher) return '-';
  if (teacher.userId && typeof teacher.userId === 'object') {
    return `${teacher.userId.firstName} ${teacher.userId.lastName}`;
  }
  return '-';
};

export default function Courses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: TabKey = (TABS.find((t) => t.key === searchParams.get('tab'))?.key || 'courses');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const cRes = await api.get('/courses');
        setCourses(cRes.data.courses || []);
      } catch {
        setError('Failed to load courses');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="p-6 text-slate-500">Loading courses...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <PageHeader icon={BookOpen} title="My Courses" subtitle={SUBTITLES[tab]} />

      <div className="bg-white rounded-xl shadow-sm p-2 flex flex-wrap gap-1">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setSearchParams(key === 'courses' ? {} : { tab: key })}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              tab === key ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {tab === 'notes' && <StudentNotes embedded />}
      {tab === 'assignments' && <StudentAssignments embedded />}
      {tab === 'exams' && <StudentExams embedded />}

      {tab === 'courses' && (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((course) => (
          <div key={course.id} className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 bg-sky-100 rounded-lg flex items-center justify-center">
                <Book size={20} className="text-sky-600" />
              </div>
              {course.level && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full">
                  <GraduationCap size={12} /> {course.level}
                </span>
              )}
            </div>
            <h3 className="text-lg font-semibold text-slate-900">{course.name}</h3>
            <p className="text-sm text-slate-500 mt-1">{course.code}</p>
            <div className="mt-4 space-y-2 text-sm text-slate-600">
              <p>
                <span className="font-medium">Teacher:</span> {teacherName(course)}
              </p>
              {Array.isArray(course.departmentIds) && course.departmentIds.length > 0 && (
                <p className="flex items-center gap-1">
                  <Building2 size={14} className="text-slate-400" />
                  {course.departmentIds.map((d) => (typeof d === 'object' ? d.name : d)).join(', ')}
                </p>
              )}
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-4 text-sm">
              <span className="flex items-center gap-1 text-slate-500">
                <FileText size={14} /> {course._count?.notes ?? 0} Notes
              </span>
              <span className="flex items-center gap-1 text-slate-500">
                <ClipboardList size={14} /> {course._count?.assignments ?? 0} Assignments
              </span>
              <span className="flex items-center gap-1 text-slate-500">
                <BookMarked size={14} /> {course._count?.exams ?? 0} Exams
              </span>
            </div>
            <Link
              to={`/student/courses/${course.id}`}
              className="mt-4 inline-flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 font-medium"
            >
              View Details <ChevronRight size={16} />
            </Link>
          </div>
        ))}
        {courses.length === 0 && (
          <div className="col-span-full text-center py-12 text-slate-500">
            <BookOpen size={48} className="mx-auto text-slate-300 mb-3" />
            <p>No courses found for your level and trade</p>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
