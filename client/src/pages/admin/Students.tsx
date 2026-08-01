import { useState, useEffect } from 'react';
import api from '../../api/client';
import { GraduationCap, Plus, Edit2, Trash2, X } from 'lucide-react';
import type { Student, Parent, Class, Department } from '../../types';

interface FormData {
  firstName: string;
  lastName: string;
  departmentId: string;
  classId: string;
  parentId: string;
  gender: string;
  dateOfBirth: string;
  phone: string;
  address: string;
}

const emptyForm: FormData = {
  firstName: '',
  lastName: '',
  departmentId: '',
  classId: '',
  parentId: '',
  gender: '',
  dateOfBirth: '',
  phone: '',
  address: '',
};

export default function Students() {
  const [students, setStudents] = useState<Student[]>([]);
  const [trades, setTrades] = useState<Department[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [parents, setParents] = useState<Parent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);

  const fetchTrades = async () => {
    try {
      const res = await api.get('/departments');
      setTrades(res.data.departments || []);
    } catch { /* fetch failed silently */ }
  };

  const fetchClasses = async () => {
    try {
      const res = await api.get('/classes');
      setClasses(res.data.classes || []);
    } catch { /* fetch failed silently */ }
  };

  const fetchParents = async () => {
    try {
      const res = await api.get('/parents');
      setParents(res.data.parents || []);
    } catch { /* fetch failed silently */ }
  };

  const fetchStudents = async () => {
    try {
      const res = await api.get('/students');
      setStudents(res.data.students || []);
    } catch {
      setError('Failed to load students');
    }
  };

  useEffect(() => {
    const init = async () => {
      await Promise.all([fetchStudents(), fetchTrades(), fetchClasses(), fetchParents()]);
      setLoading(false);
    };
    init();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (student: Student) => {
    setEditing(student);
    const userObj = student.userId && typeof student.userId === 'object' ? student.userId : null;
    setForm({
      firstName: userObj?.firstName || '',
      lastName: userObj?.lastName || '',
      departmentId: typeof student.departmentId === 'object' && student.departmentId ? student.departmentId.id : (student.departmentId?.toString() || ''),
      classId: typeof student.classId === 'object' && student.classId ? student.classId.id : (student.classId?.toString() || ''),
      parentId: student.parentId && typeof student.parentId === 'object' ? student.parentId.id || '' : (student.parentId?.toString() || ''),
      gender: student.gender || '',
      dateOfBirth: student.dateOfBirth ? student.dateOfBirth.slice(0, 10) : '',
      phone: student.phone || '',
      address: student.address || '',
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = {
        departmentId: form.departmentId,
        classId: form.classId,
        parentId: form.parentId,
        gender: form.gender || undefined,
        dateOfBirth: form.dateOfBirth || undefined,
        phone: form.phone || undefined,
        address: form.address || undefined,
      };
      if (editing) {
        payload.firstName = form.firstName || undefined;
        payload.lastName = form.lastName || undefined;
        await api.put(`/students/${editing.id}`, payload);
      } else {
        payload.firstName = form.firstName;
        payload.lastName = form.lastName;
        await api.post('/students', payload);
      }
      await fetchStudents();
      setShowForm(false);
      setEditing(null);
      setForm(emptyForm);
    } catch {
      setError(editing ? 'Failed to update student' : 'Failed to create student');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this student?')) return;
    try {
      await api.delete(`/students/${id}`);
      setStudents((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError('Failed to delete student');
    }
  };

  if (loading) return <div className="p-6 text-slate-500">Loading students...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <GraduationCap className="text-indigo-600" size={28} />
          <h1 className="text-2xl font-bold text-slate-900">Students</h1>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
          <Plus size={18} />
          Add Student
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit Student' : 'Add Student'}</h2>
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
                <label className="block text-sm font-medium text-slate-700 mb-1">Trade</label>
                <select required={!editing} value={form.departmentId}
                  onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  <option value="">Select trade</option>
                  {trades.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Class</label>
                <select required={!editing} value={form.classId}
                  onChange={(e) => setForm({ ...form, classId: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  <option value="">Select class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Parent</label>
                <select required={!editing} value={form.parentId}
                  onChange={(e) => setForm({ ...form, parentId: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  <option value="">Select parent</option>
                  {parents.map((p) => (
                    <option key={p.id} value={p.id}>
                      {typeof p.userId === 'object' ? `${p.userId.firstName} ${p.userId.lastName}` : p.id}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Gender</label>
                <select value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
                <input type="date" value={form.dateOfBirth}
                  onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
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
                <th className="text-left p-4 text-sm font-medium text-slate-500">Email</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Trade</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Class</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Parent</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {students.map((student) => (
                <tr key={student.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">
                    {student.userId && typeof student.userId === 'object' ? `${student.userId.firstName} ${student.userId.lastName}` : '-'}
                  </td>
                  <td className="p-4 text-sm text-slate-600">{student.userId && typeof student.userId === 'object' ? student.userId.email : '-'}</td>
                  <td className="p-4 text-sm text-slate-600">{typeof student.departmentId === 'object' && student.departmentId ? student.departmentId.name : '-'}</td>
                  <td className="p-4 text-sm text-slate-600">{typeof student.classId === 'object' && student.classId ? student.classId.name : '-'}</td>
                  <td className="p-4 text-sm text-slate-600">
                    {student.parentId && typeof student.parentId === 'object' && typeof student.parentId.userId === 'object'
                      ? `${student.parentId.userId.firstName} ${student.parentId.userId.lastName}`
                      : student.parentId && typeof student.parentId === 'object'
                        ? `${(student.parentId as { userId?: { firstName?: string; lastName?: string } }).userId?.firstName || ''} ${(student.parentId as { userId?: { firstName?: string; lastName?: string } }).userId?.lastName || ''}`
                        : '-'}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <button onClick={() => openEdit(student)}
                        className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 transition-colors">
                        <Edit2 size={16} /> Edit
                      </button>
                      <button onClick={() => handleDelete(student.id)}
                        className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors">
                        <Trash2 size={16} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-sm text-slate-500">No students found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
