import { useState, useEffect } from 'react';
import api from '../../api/client';
import { BookOpen, Plus, Edit2, Trash2, X } from 'lucide-react';
import type { Teacher, Course } from '../../types';

interface FormData {
  firstName: string;
  lastName: string;
  qualification: string;
  phone: string;
  address: string;
  hireDate: string;
  courseIds: string[];
}

const emptyForm: FormData = {
  firstName: '',
  lastName: '',
  qualification: '',
  phone: '',
  address: '',
  hireDate: '',
  courseIds: [],
};

export default function Teachers() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);

  const fetchTeachers = async () => {
    try {
      const res = await api.get('/teachers');
      setTeachers(res.data.teachers || []);
    } catch {
      setError('Failed to load teachers');
    }
  };

  const fetchCourses = async () => {
    try {
      const res = await api.get('/courses');
      setCourses(res.data.courses || []);
    } catch { /* courses fetch failed silently */ }
  };

  useEffect(() => {
    const init = async () => {
      await Promise.all([fetchTeachers(), fetchCourses()]);
      setLoading(false);
    };
    init();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (teacher: Teacher) => {
    setEditing(teacher);
    const userObj = teacher.userId && typeof teacher.userId === 'object' ? teacher.userId : null;
    const courseIds: string[] = [];
    if (teacher.courseIds) {
      (Array.isArray(teacher.courseIds) ? teacher.courseIds : []).forEach((c: string | Course) => {
        if (c && typeof c === 'object') courseIds.push(c.id);
        else if (typeof c === 'string') courseIds.push(c);
      });
    }
    setForm({
      firstName: userObj?.firstName || '',
      lastName: userObj?.lastName || '',
      qualification: teacher.qualification || '',
      phone: teacher.phone || '',
      address: teacher.address || '',
      hireDate: teacher.hireDate ? teacher.hireDate.slice(0, 10) : '',
      courseIds,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = {
        qualification: form.qualification || undefined,
        phone: form.phone || undefined,
        address: form.address || undefined,
        hireDate: form.hireDate || undefined,
        courseIds: form.courseIds,
      };
      if (editing) {
        payload.firstName = form.firstName || undefined;
        payload.lastName = form.lastName || undefined;
        await api.put(`/teachers/${editing.id}`, payload);
      } else {
        payload.firstName = form.firstName;
        payload.lastName = form.lastName;
        await api.post('/teachers', payload);
      }
      await fetchTeachers();
      setShowForm(false);
      setEditing(null);
      setForm(emptyForm);
    } catch {
      setError(editing ? 'Failed to update teacher' : 'Failed to create teacher');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this teacher?')) return;
    try {
      await api.delete(`/teachers/${id}`);
      setTeachers((prev) => prev.filter((t) => t.id !== id));
    } catch {
      setError('Failed to delete teacher');
    }
  };

  if (loading) return <div className="p-6 text-slate-500">Loading teachers...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BookOpen className="text-indigo-600" size={28} />
          <h1 className="text-2xl font-bold text-slate-900">Teachers</h1>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
          <Plus size={18} />
          Add Teacher
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit Teacher' : 'Add Teacher'}</h2>
              <button onClick={() => { setShowForm(false); setEditing(null); }} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">First Name</label>
                  <input type="text" required value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Last Name</label>
                  <input type="text" required value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Qualification</label>
                <input type="text" value={form.qualification}
                  onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                <input type="text" value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                <input type="text" value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Hire Date</label>
                <input type="date" value={form.hireDate}
                  onChange={(e) => setForm({ ...form, hireDate: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Courses (required)</label>
                <select multiple required
                  value={form.courseIds}
                  onChange={(e) => {
                    const selected = Array.from(e.target.selectedOptions, (o) => o.value);
                    setForm({ ...form, courseIds: selected });
                  }}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[120px]">
                  {courses.length === 0 && <option disabled>No courses available</option>}
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>{course.code} - {course.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setShowForm(false); setEditing(null); }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
                  {editing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Name</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Qualification</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Courses</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {teachers.map((teacher) => (
                <tr key={teacher.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">
                    {teacher.userId && typeof teacher.userId === 'object' ? `${teacher.userId.firstName} ${teacher.userId.lastName}` : '-'}
                  </td>
                  <td className="p-4 text-sm text-slate-600">{teacher.qualification || '-'}</td>
                  <td className="p-4 text-sm text-slate-600">
                    {teacher.courseIds && Array.isArray(teacher.courseIds)
                      ? (teacher.courseIds as Array<string | Course>)
                          .filter((c): c is Course => !!(c && typeof c === 'object'))
                          .map((c) => c.name)
                          .join(', ') || '-'
                      : '-'}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <button onClick={() => openEdit(teacher)}
                        className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 transition-colors">
                        <Edit2 size={16} /> Edit
                      </button>
                      <button onClick={() => handleDelete(teacher.id)}
                        className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors">
                        <Trash2 size={16} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {teachers.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-sm text-slate-500">No teachers found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
