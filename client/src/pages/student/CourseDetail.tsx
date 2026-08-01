import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { BookOpen, ArrowLeft, FileText, ClipboardList, User, Book } from 'lucide-react';
import type { Enrollment } from '../../types';

export default function CourseDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const studentId = user?.student?.id;
        if (!studentId || !id) return;

        const enrollRes = await api.get(`/enrollments/student/${studentId}`);
        const enrollments: Enrollment[] = enrollRes.data.enrollments || [];
        const found = enrollments.find(
          (e) => e.courseId === id || e.course?.id === id
        );
        if (!found) {
          setError('Course not found');
          return;
        }

        const courseId = found.courseId || found.course?.id;
        if (courseId) {
          const [notesRes, assignRes] = await Promise.all([
            api.get(`/notes/course/${courseId}`),
            api.get(`/assignments/course/${courseId}`),
          ]);
          const notes = notesRes.data.notes || [];
          const assigns = assignRes.data.assignments || [];
          setEnrollment({ ...found, notesCount: notes.length, assignmentsCount: assigns.length } as Enrollment & { notesCount: number; assignmentsCount: number });
        } else {
          setEnrollment(found);
        }
      } catch {
        setError('Failed to load course details');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, user]);

  if (loading) return <div className="p-6 text-slate-500">Loading course details...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;
  if (!enrollment?.course) return <div className="p-6 text-slate-500">Course not found</div>;

  const course = enrollment.course;

  return (
    <div className="space-y-6">
      <Link
        to="/student/courses"
        className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 font-medium"
      >
        <ArrowLeft size={16} />
        Back to Courses
      </Link>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
            <Book size={24} className="text-indigo-600" />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-slate-900">{course.name}</h1>
            <p className="text-sm text-slate-500 mt-1">{course.code}</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <User size={16} className="text-slate-400" />
            <span className="font-medium text-slate-700">Teacher:</span>
            {course.teacher?.userId && typeof course.teacher.userId === 'object'
              ? `${course.teacher.userId.firstName} ${course.teacher.userId.lastName}`
              : '-'}
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <BookOpen size={16} className="text-slate-400" />
            <span className="font-medium text-slate-700">Subject:</span>
            {course.subject?.name || '-'}
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <FileText size={16} className="text-slate-400" />
            <span className="font-medium text-slate-700">Notes:</span>
            {(enrollment as Enrollment & { notesCount?: number }).notesCount ?? course._count?.notes ?? 0}
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <ClipboardList size={16} className="text-slate-400" />
            <span className="font-medium text-slate-700">Assignments:</span>
            {(enrollment as Enrollment & { assignmentsCount?: number }).assignmentsCount ?? course._count?.assignments ?? 0}
          </div>
        </div>

        {course.description && (
          <div className="mt-6 pt-6 border-t border-slate-200">
            <h3 className="text-sm font-medium text-slate-700 mb-2">Description</h3>
            <p className="text-sm text-slate-600">{course.description}</p>
          </div>
        )}
      </div>
    </div>
  );
}
