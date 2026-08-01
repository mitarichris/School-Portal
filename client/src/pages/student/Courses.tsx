import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { BookOpen, Book, FileText, ClipboardList, ChevronRight } from 'lucide-react';
import type { Enrollment } from '../../types';

export default function Courses() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const studentId = user?.student?.id;
        if (!studentId) return;

        const enrollRes = await api.get(`/enrollments/student/${studentId}`);
        const list = enrollRes.data.enrollments || [];

        const enriched = await Promise.all(
          list.map(async (enrollment: Enrollment) => {
            const courseId = enrollment.courseId || enrollment.course?.id;
            if (!courseId) return { ...enrollment, notesCount: 0, assignmentsCount: 0 };
            try {
              const [notesRes, assignRes] = await Promise.all([
                api.get(`/notes/course/${courseId}`),
                api.get(`/assignments/course/${courseId}`),
              ]);
              const notes = notesRes.data.notes || [];
              const assigns = assignRes.data.assignments || [];
              return { ...enrollment, notesCount: notes.length, assignmentsCount: assigns.length };
            } catch {
              return { ...enrollment, notesCount: 0, assignmentsCount: 0 };
            }
          })
        );
        setEnrollments(enriched);
      } catch {
        setError('Failed to load courses');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  if (loading) return <div className="p-6 text-slate-500">Loading courses...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <BookOpen className="text-indigo-600" size={28} />
        <h1 className="text-2xl font-bold text-slate-900">My Courses</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {enrollments.map((enrollment) => {
          const course = enrollment.course;
          return (
            <div key={enrollment.id} className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                  <Book size={20} className="text-indigo-600" />
                </div>
              </div>
              <h3 className="text-lg font-semibold text-slate-900">{course?.name || 'Unknown Course'}</h3>
              <p className="text-sm text-slate-500 mt-1">{course?.code}</p>
              <div className="mt-4 space-y-2 text-sm text-slate-600">
                <p>
                  <span className="font-medium">Teacher:</span>{' '}
                  {course?.teacher?.userId && typeof course.teacher.userId === 'object'
                    ? `${course.teacher.userId.firstName} ${course.teacher.userId.lastName}`
                    : '-'}
                </p>
                <p>
                  <span className="font-medium">Subject:</span>{' '}
                  {course?.subject?.name || '-'}
                </p>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-4 text-sm">
                <span className="flex items-center gap-1 text-slate-500">
                  <FileText size={14} /> {(enrollment as Enrollment & { notesCount?: number }).notesCount ?? course?._count?.notes ?? 0} Notes
                </span>
                <span className="flex items-center gap-1 text-slate-500">
                  <ClipboardList size={14} /> {(enrollment as Enrollment & { assignmentsCount?: number }).assignmentsCount ?? course?._count?.assignments ?? 0} Assignments
                </span>
              </div>
              <Link
                to={`/student/courses/${course?.id}`}
                className="mt-4 inline-flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 font-medium"
              >
                View Details <ChevronRight size={16} />
              </Link>
            </div>
          );
        })}
        {enrollments.length === 0 && (
          <div className="col-span-full text-center py-12 text-slate-500">
            <BookOpen size={48} className="mx-auto text-slate-300 mb-3" />
            <p>No enrolled courses found</p>
          </div>
        )}
      </div>
    </div>
  );
}
