import { useState, useEffect } from 'react';
import api from '../../api/client';
import { Library, Plus, Edit2, Trash2, X } from 'lucide-react';
import type { Course, Teacher, Department } from '../../types';

interface FormData {
  name: string;
  code: string;
  description: string;
  credits: string;
  semester: string;
  teacherId: string;
  departmentIds: string[];
}

const emptyForm: FormData = { name: '', code: '', description: '', credits: '', semester: '', teacherId: '', departmentIds: [] };

export default function Courses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [trades, setTrades] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormData>(emptyForm);

  const fetchCourses = async () => {
    const res = await api.get('/courses');
    setCourses(res.data.courses || []);
  };

  const fetchTeachers = async () => {
    const res = await api.get('/teachers');
    setTeachers(res.data.teachers || []);
  };

  const fetchTrades = async () => {
    const res = await api.get('/departments');
    setTrades(res.data.departments || []);
  };

  useEffect(() => {
    const init = async () => {
      try {
        await Promise.all([fetchCourses(), fetchTeachers(), fetchTrades()]);
      } catch {
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (course: Course) => {
    setEditing(course);
    const deptIds = Array.isArray(course.departmentIds)
      ? course.departmentIds.map((d: string | Department) => (typeof d === 'object' ? d.id : d))
      : [];
    setForm({
      name: course.name,
      code: course.code,
      description: course.description || '',
      credits: course.credits?.toString() || '',
      semester: course.semester || '',
      teacherId: typeof course.teacherId === 'object' && course.teacherId ? course.teacherId.id : (course.teacherId?.toString() || ''),
      departmentIds: deptIds,
    });
    setShowModal(true);
  };

  const toggleTrade = (id: string) => {
    setForm((prev) => ({
      ...prev,
      departmentIds: prev.departmentIds.includes(id)
        ? prev.departmentIds.filter((d) => d !== id)
        : [...prev.departmentIds, id],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: form.name,
        code: form.code,
        description: form.description || undefined,
        credits: form.credits ? parseInt(form.credits) : undefined,
        semester: form.semester || undefined,
        teacherId: form.teacherId || undefined,
        departmentIds: form.departmentIds,
      };

      if (editing) {
        await api.put(`/courses/${editing.id}`, payload);
      } else {
        await api.post('/courses', payload);
      }
      setShowModal(false);
      await fetchCourses();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error?.response?.data?.message || (editing ? 'Failed to update course' : 'Failed to create course'));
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
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Library className="text-indigo-600" size={28} />
          <h1 className="text-2xl font-bold text-slate-900">Courses</h1>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium">
          <Plus size={18} />
          Add Course
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-red-500 hover:text-red-700 ml-2">&times;</button>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Name</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Code</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Teacher</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Trades</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Enrollments</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {courses.map((course) => (
                <tr key={course.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">{course.name}</td>
                  <td className="p-4 text-sm text-slate-600">{course.code}</td>
                  <td className="p-4 text-sm text-slate-600">
                    {course.teacherId && typeof course.teacherId === 'object' && typeof course.teacherId.userId === 'object'
                      ? `${course.teacherId.userId.firstName} ${course.teacherId.userId.lastName}` : '-'}
                  </td>
                  <td className="p-4 text-sm text-slate-600">
                    {Array.isArray(course.departmentIds)
                      ? course.departmentIds.map((d: string | Department) => (typeof d === 'object' ? d.name : d)).join(', ')
                      : '-'}
                  </td>
                  <td className="p-4 text-sm text-slate-600">{course._count?.enrollments ?? 0}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <button onClick={() => openEdit(course)}
                        className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 transition-colors">
                        <Edit2 size={16} /> Edit
                      </button>
                      <button onClick={() => handleDelete(course.id)}
                        className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors">
                        <Trash2 size={16} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {courses.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-sm text-slate-500">No courses found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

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
                <input required value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Course Code *</label>
                <input required value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Credits</label>
                  <input type="number" min="0" value={form.credits}
                    onChange={(e) => setForm({ ...form, credits: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Semester</label>
                  <input value={form.semester}
                    onChange={(e) => setForm({ ...form, semester: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Teacher *</label>
                <select required value={form.teacherId}
                  onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  <option value="">-- Select Teacher --</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.userId && typeof t.userId === 'object' ? `${t.userId.firstName} ${t.userId.lastName}` : t.id}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Trades</label>
                <div className="space-y-2 max-h-40 overflow-y-auto border border-slate-300 rounded-lg p-3">
                  {trades.map((t) => (
                    <label key={t.id} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={form.departmentIds.includes(t.id)}
                        onChange={() => toggleTrade(t.id)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                      {t.name}
                    </label>
                  ))}
                  {trades.length === 0 && <p className="text-sm text-slate-400">No trades available</p>}
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50">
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
