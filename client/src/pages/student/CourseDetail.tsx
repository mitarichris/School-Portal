import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/client';
import { ArrowLeft, FileText, ClipboardList, BookMarked, User, Book, GraduationCap, Building2 } from 'lucide-react';
import type { Course, Note, Assignment, Exam } from '../../types';

interface CourseDetailData extends Course {
  notes?: Note[];
  assignments?: Assignment[];
  exams?: Exam[];
}

const teacherName = (course: Course): string => {
  const teacher = course.teacherId && typeof course.teacherId === 'object' ? course.teacherId : course.teacher;
  if (!teacher) return '-';
  if (teacher.userId && typeof teacher.userId === 'object') {
    return `${teacher.userId.firstName} ${teacher.userId.lastName}`;
  }
  return '-';
};

export default function CourseDetail() {
  const { id } = useParams<{ id: string }>();
  const [course, setCourse] = useState<CourseDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!id) return;
        const res = await api.get(`/courses/${id}`);
        setCourse(res.data.course);
      } catch {
        setError('Course not found');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) return <div className="p-6 text-slate-500">Loading course details...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;
  if (!course) return <div className="p-6 text-slate-500">Course not found</div>;

  const notes = course.notes || [];
  const assignments = course.assignments || [];
  const exams = course.exams || [];
  const fileLabel = (fileUrl?: string) => fileUrl?.split('.').pop()?.toUpperCase() || 'View';
  const trades = Array.isArray(course.departmentIds)
    ? course.departmentIds.map((d) => (typeof d === 'object' ? d.name : d)).filter(Boolean).join(', ')
    : '';

  return (
    <div className="space-y-6">
      <Link
        to="/student/courses"
        className="inline-flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 font-medium"
      >
        <ArrowLeft size={16} />
        Back to Courses
      </Link>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-sky-100 rounded-lg flex items-center justify-center">
            <Book size={24} className="text-sky-600" />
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
            {teacherName(course)}
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <GraduationCap size={16} className="text-slate-400" />
            <span className="font-medium text-slate-700">Level:</span>
            {course.level || '-'}
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Building2 size={16} className="text-slate-400" />
            <span className="font-medium text-slate-700">Trade:</span>
            {trades || '-'}
          </div>
        </div>

        {course.description && (
          <div className="mt-6 pt-6 border-t border-slate-200">
            <h3 className="text-sm font-medium text-slate-700 mb-2">Description</h3>
            <p className="text-sm text-slate-600">{course.description}</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center gap-2">
            <FileText size={18} className="text-sky-600" />
            <h2 className="font-semibold text-slate-900">Notes</h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {notes.map((note) => (
              <li key={note.id} className="p-4">
                <p className="text-sm font-medium text-slate-900">{note.title}</p>
                {note.fileUrl && (
                  <a
                    href={note.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-sky-600 hover:text-sky-800 underline mt-1 inline-block"
                  >
                    Open {fileLabel(note.fileUrl)}
                  </a>
                )}
              </li>
            ))}
            {notes.length === 0 && <li className="p-4 text-sm text-slate-500">No notes yet</li>}
          </ul>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center gap-2">
            <ClipboardList size={18} className="text-sky-600" />
            <h2 className="font-semibold text-slate-900">Assignments</h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {assignments.map((a) => (
              <li key={a.id} className="p-4">
                <p className="text-sm font-medium text-slate-900">{a.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Due: {a.dueDate ? new Date(a.dueDate).toLocaleDateString() : '-'}
                </p>
                {a.fileUrl && (
                  <a
                    href={a.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-sky-600 hover:text-sky-800 underline mt-1 inline-block"
                  >
                    Open {fileLabel(a.fileUrl)}
                  </a>
                )}
              </li>
            ))}
            {assignments.length === 0 && <li className="p-4 text-sm text-slate-500">No assignments yet</li>}
          </ul>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center gap-2">
            <BookMarked size={18} className="text-sky-600" />
            <h2 className="font-semibold text-slate-900">Exams</h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {exams.map((e) => (
              <li key={e.id} className="p-4">
                <p className="text-sm font-medium text-slate-900">{e.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {e.examDate ? new Date(e.examDate).toLocaleDateString() : ''} {e.type ? `- ${e.type}` : ''}
                </p>
                {e.fileUrl && (
                  <a
                    href={e.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-sky-600 hover:text-sky-800 underline mt-1 inline-block"
                  >
                    Open {fileLabel(e.fileUrl)}
                  </a>
                )}
              </li>
            ))}
            {exams.length === 0 && <li className="p-4 text-sm text-slate-500">No exams yet</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
