import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { Library, Plus, Edit2, Trash2, X, ChevronDown, ChevronRight, Users, FileText, ClipboardList, BookMarked } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import TeacherNotes from './Notes';
import TeacherAssignments from './Assignments';
import TeacherExams from './Exams';
import type { Course } from '../../types';

const TABS = [
  { key: 'courses', label: 'Courses', icon: Library },
  { key: 'notes', label: 'Notes', icon: FileText },
  { key: 'assignments', label: 'Assignments', icon: ClipboardList },
  { key: 'exams', label: 'Exams', icon: BookMarked },
] as const;

type TabKey = (typeof TABS)[number]['key'];

const SUBTITLES: Record<TabKey, string> = {
  courses: 'Manage the courses you teach',
  notes: 'Create & share course notes',
  assignments: 'Create & track assignments',
  exams: 'Manage exams for your courses',
};

interface CourseStudent {
  id: string;
  name: string;
  level: string;
  trade: string;
}

const LEVELS = ['Level 3', 'Level 4', 'Level 5'];
const TERMS = ['Term 1', 'Term 2', 'Term 3'];

const toTermValue = (term?: string): string => {
  if (!term) return '';
  const t = String(term).trim().toLowerCase().replace('term', '').trim();
  return ['1', '2', '3'].includes(t) ? `Term ${t}` : '';
};

interface FormData {
  name: string;
  code: string;
  description: string;
  credits: string;
  term: string;
  level: string;
}

const emptyForm: FormData = { name: '', code: '', description: '', credits: '', term: '', level: '' };

export default function Courses({ embedded = false }: { embedded?: boolean }) {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: TabKey = TABS.find((t) => t.key === searchParams.get('tab'))?.key || 'courses';
  const openStudents = searchParams.get('students') === 'open';
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [courseStudents, setCourseStudents] = useState<Record<string, CourseStudent[]>>({});
  const [expandedCourse, setExpandedCourse] = useState<Record<string, boolean>>({});

  const teacherId = user?.teacher?.id;

  const fetchCourses = useCallback(async () => {
    if (!teacherId) return;
    const res = await api.get(`/courses/teacher/${teacherId}`);
    const coursesData: Course[] = res.data.courses || [];
    setCourses(coursesData);

    const studentResults = await Promise.all(
      coursesData.map(async (c) => {
        try {
          const sRes = await api.get(`/courses/${c.id}/students`);
          return [c.id, sRes.data?.students || []] as const;
        } catch {
          return [c.id, []] as const;
        }
      })
    );
    const studentMap: Record<string, CourseStudent[]> = {};
    studentResults.forEach(([courseId, list]) => { studentMap[courseId] = list as CourseStudent[]; });
    setCourseStudents(studentMap);
  }, [teacherId]);

  useEffect(() => {
    const init = async () => {
      try {
        await fetchCourses();
      } catch {
        setError('Failed to load courses');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [teacherId, fetchCourses]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (course: Course) => {
    setEditing(course);
    setForm({
      name: course.name,
      code: course.code,
      description: course.description || '',
      credits: course.credits?.toString() || '',
      term: toTermValue(course.term),
      level: course.level || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherId) return;
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: form.name,
        code: form.code,
        description: form.description || undefined,
        credits: form.credits ? parseInt(form.credits) : undefined,
        term: form.term || undefined,
        level: form.level || undefined,
        teacherId,
      };

      if (editing) {
        await api.put(`/courses/${editing.id}`, payload);
      } else {
        await api.post('/courses', payload);
      }
      setShowModal(false);
      await fetchCourses();
    } catch {
      setError(editing ? 'Failed to update course' : 'Failed to create course');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;
    try {
      await api.delete(`/courses/${id}`);
      setCourses((prev) => prev.filter((c) => c.id !== id));
    } catch {
      setError('Failed to delete course');
    }
  };

  if (loading) return <div className="p-6 text-slate-500">Loading courses...</div>;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Library}
        title="My Courses"
        subtitle={SUBTITLES[tab]}
        compact={embedded}
        actions={
          tab === 'courses' ? (
            <button
              onClick={openCreate}
              className="flex items-center gap-2 px-4 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700 transition-colors text-sm font-medium"
            >
              <Plus size={18} />
              Add Course
            </button>
          ) : undefined
        }
      />

      <div className="bg-white rounded-xl shadow-sm p-2 flex flex-wrap gap-1">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => {
              setShowModal(false);
              setSearchParams(key === 'courses' ? {} : { tab: key });
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              tab === key ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {tab === 'notes' && <TeacherNotes embedded />}
      {tab === 'assignments' && <TeacherAssignments embedded />}
      {tab === 'exams' && <TeacherExams embedded />}

      {tab === 'courses' && error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-red-500 hover:text-red-700 ml-2">&times;</button>
        </div>
      )}

      {tab === 'courses' && (
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Name</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Code</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Level</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Credits</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Students</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Assignments</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Exams</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {courses.map((course) => {
                const students = courseStudents[course.id] || [];
                const isOpen = openStudents ? expandedCourse[course.id] !== false : !!expandedCourse[course.id];
                return (
                  <FragmentRow key={course.id} course={course} students={students} isOpen={isOpen}
                    onToggle={() => setExpandedCourse((prev) => ({ ...prev, [course.id]: !prev[course.id] }))}
                    onEdit={() => openEdit(course)}
                    onDelete={() => handleDelete(course.id)}
                  />
                );
              })}
              {courses.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-sm text-slate-500">No courses found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit Course' : 'Add Course'}</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Course Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Course Code *</label>
                <input
                  required
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Level *</label>
                  <select
                    required
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="">-- Select Level --</option>
                    {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Credits</label>
                  <input
                    type="number"
                    min="0"
                    value={form.credits}
                    onChange={(e) => setForm({ ...form, credits: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Term</label>
                  <select
                    value={form.term}
                    onChange={(e) => setForm({ ...form, term: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="">-- Select Term --</option>
                    {TERMS.map((t) => <option key={t} value={t}>{t.replace('Term ', '')}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editing ? 'Update Course' : 'Create Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function FragmentRow({ course, students, isOpen, onToggle, onEdit, onDelete }: {
  course: Course;
  students: CourseStudent[];
  isOpen: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <>
      <tr className="hover:bg-slate-50">
        <td className="p-4 text-sm font-medium text-slate-900">{course.name}</td>
        <td className="p-4 text-sm text-slate-600">{course.code}</td>
        <td className="p-4 text-sm text-slate-600">{course.level || '-'}</td>
        <td className="p-4 text-sm text-slate-600">{course.credits ?? '-'}</td>
        <td className="p-4 text-sm text-slate-600">
          <button
            onClick={onToggle}
            className="inline-flex items-center gap-1 text-sky-600 hover:text-sky-800 transition-colors"
          >
            {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            {students.length}
          </button>
        </td>
        <td className="p-4 text-sm text-slate-600">{course._count?.assignments ?? 0}</td>
        <td className="p-4 text-sm text-slate-600">{course._count?.exams ?? 0}</td>
        <td className="p-4">
          <div className="flex items-center gap-3">
            <button
              onClick={onEdit}
              className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors"
            >
              <Edit2 size={16} />
              Edit
            </button>
            <button
              onClick={onDelete}
              className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors"
            >
              <Trash2 size={16} />
              Delete
            </button>
          </div>
        </td>
      </tr>
      {isOpen && (
        <tr className="bg-slate-50/60">
          <td colSpan={8} className="p-4">
            <div className="bg-white rounded-lg border border-slate-200">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200">
                <Users size={16} className="text-sky-600" />
                <span className="text-sm font-medium text-slate-700">Enrolled Students</span>
              </div>
              {students.length === 0 ? (
                <p className="p-4 text-sm text-slate-500">No students enrolled in this course</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="text-left p-3 text-sm font-medium text-slate-500">Student</th>
                        <th className="text-left p-3 text-sm font-medium text-slate-500">Level</th>
                        <th className="text-left p-3 text-sm font-medium text-slate-500">Trade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {students.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="p-3 text-sm font-medium text-slate-900">{s.name}</td>
                          <td className="p-3 text-sm text-slate-600">{s.level || '-'}</td>
                          <td className="p-3 text-sm text-slate-600">{s.trade || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
