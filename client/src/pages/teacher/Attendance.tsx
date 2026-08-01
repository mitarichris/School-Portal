import { useState, useEffect } from 'react';
import api from '../../api/client';
import { CalendarCheck, CheckSquare, Edit2, Trash2, X } from 'lucide-react';
import type { Student, Attendance } from '../../types';

export default function Attendance() {
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ studentId: '', status: 'PRESENT', date: new Date().toISOString().split('T')[0], remarks: '' });
  const [editing, setEditing] = useState<Attendance | null>(null);
  const [editForm, setEditForm] = useState({ status: 'PRESENT', date: '', remarks: '' });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sRes, aRes] = await Promise.all([
          api.get('/students'),
          api.get('/attendance'),
        ]);
        setStudents(sRes.data.students || []);
        setAttendance(aRes.data.records || []);
      } catch {
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleMark = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/attendance', {
        studentId: form.studentId,
        status: form.status,
        date: form.date,
        remarks: form.remarks || undefined,
      });
      setAttendance((prev) => [...(res.data.record ? [res.data.record] : []), ...prev]);
      setForm({ studentId: '', status: 'PRESENT', date: new Date().toISOString().split('T')[0], remarks: '' });
    } catch {
      setError('Failed to mark attendance');
    }
  };

  const openEdit = (record: Attendance) => {
    setEditing(record);
    setEditForm({
      status: record.status,
      date: record.date ? record.date.slice(0, 10) : '',
      remarks: record.remarks || '',
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      const res = await api.put(`/attendance/${editing.id}`, {
        status: editForm.status,
        remarks: editForm.remarks || undefined,
      });
      setAttendance((prev) => prev.map((r) => (r.id === editing.id ? { ...r, ...res.data.record } : r)));
      setEditing(null);
    } catch {
      setError('Failed to update attendance');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this attendance record?')) return;
    try {
      await api.delete(`/attendance/${id}`);
      setAttendance((prev) => prev.filter((r) => r.id !== id));
    } catch {
      setError('Failed to delete attendance');
    }
  };

  if (loading) return <div className="p-6 text-slate-500">Loading attendance...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <CalendarCheck className="text-indigo-600" size={28} />
        <h1 className="text-2xl font-bold text-slate-900">Attendance</h1>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Mark Attendance</h2>
        <form onSubmit={handleMark} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Student</label>
            <select
              required
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {[{ id: '', name: 'Select student' }, ...students].map((s: { id: string; userId?: string | { firstName: string; lastName: string } }) => (
                <option key={s.id || 'placeholder-student'} value={s.id}>
                  {s.userId && typeof s.userId === 'object' ? `${s.userId.firstName} ${s.userId.lastName}` : s.id}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="PRESENT">Present</option>
              <option value="ABSENT">Absent</option>
              <option value="LATE">Late</option>
              <option value="EXCUSED">Excused</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
            <input
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Remarks</label>
            <input
              type="text"
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="md:col-span-2 lg:col-span-4">
            <button
              type="submit"
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
            >
              <CheckSquare size={18} />
              Mark Attendance
            </button>
          </div>
        </form>
      </div>



      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Edit Attendance</h2>
              <button onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpdate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Student</label>
                <p className="text-sm text-slate-900 font-medium px-3 py-2 bg-slate-50 rounded-lg">
                  {editing.studentId && typeof editing.studentId === 'object' && typeof editing.studentId.userId === 'object'
                    ? `${editing.studentId.userId.firstName} ${editing.studentId.userId.lastName}`
                    : '-'}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="LATE">Late</option>
                  <option value="EXCUSED">Excused</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Remarks</label>
                <input
                  type="text"
                  value={editForm.remarks}
                  onChange={(e) => setEditForm({ ...editForm, remarks: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
                >
                  Update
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
                <th className="text-left p-4 text-sm font-medium text-slate-500">Student</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Status</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Date</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Remarks</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {attendance.map((record) => (
                <tr key={record.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">
                    {record.studentId && typeof record.studentId === 'object' && typeof record.studentId.userId === 'object'
                      ? `${record.studentId.userId.firstName} ${record.studentId.userId.lastName}`
                      : record.studentId && typeof record.studentId === 'object'
                      ? record.studentId.id
                      : '-'}
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        record.status === 'PRESENT'
                          ? 'bg-emerald-100 text-emerald-700'
                          : record.status === 'ABSENT'
                          ? 'bg-red-100 text-red-700'
                          : record.status === 'LATE'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {record.status}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-slate-600">
                    {new Date(record.date).toLocaleDateString()}
                  </td>
                  <td className="p-4 text-sm text-slate-600">{record.remarks || '-'}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => openEdit(record)}
                        className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 transition-colors"
                      >
                        <Edit2 size={16} />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(record.id)}
                        className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors"
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {attendance.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-sm text-slate-500">No attendance records found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
