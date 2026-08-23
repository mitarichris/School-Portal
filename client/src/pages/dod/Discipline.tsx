import { useState, useEffect, useCallback } from 'react';
import api from '../../api/client';
import { ClipboardList, Plus, Edit2, Trash2, X } from 'lucide-react';
import type { Discipline, Student } from '../../types';
import PageHeader from '../../components/common/PageHeader';

const DISCIPLINE_TOTAL = 40;

interface FormData {
  studentId: string;
  incident: string;
  description: string;
  severity: string;
  action: string;
  marksDeducted: string;
  date: string;
}

const emptyForm: FormData = {
  studentId: '',
  incident: '',
  description: '',
  severity: 'MINOR',
  action: '',
  marksDeducted: '',
  date: new Date().toISOString().split('T')[0],
};

export default function Discipline() {
  const [records, setRecords] = useState<Discipline[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Discipline | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    const [dRes, sRes] = await Promise.all([
      api.get('/discipline'),
      api.get('/students'),
    ]);
    setRecords(dRes.data.records || []);
    setStudents(sRes.data.students || []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await fetchData();
      } catch {
        if (!cancelled) setError('Failed to load data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [fetchData]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (record: Discipline) => {
    setEditing(record);
    const studentId = typeof record.studentId === 'object' ? record.studentId.id : record.studentId;
    setForm({
      studentId: studentId || '',
      incident: record.incident,
      description: record.description || '',
      severity: record.severity || 'MINOR',
      action: record.action || '',
      marksDeducted: record.marksDeducted?.toString() || '',
      date: record.date ? record.date.slice(0, 10) : '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        studentId: form.studentId,
        incident: form.incident,
        description: form.description || undefined,
        severity: form.severity || undefined,
        action: form.action || undefined,
        marksDeducted: form.marksDeducted ? Number(form.marksDeducted) : 0,
        date: form.date || undefined,
      };
      if (editing) {
        const res = await api.put(`/discipline/${editing.id}`, payload);
        setRecords((prev) => prev.map((r) => (r.id === editing.id ? { ...r, ...res.data.record } : r)));
      } else {
        const res = await api.post('/discipline', payload);
        if (res.data.record) setRecords((prev) => [res.data.record, ...prev]);
      }
      setShowModal(false);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error?.response?.data?.message || 'Failed to save incident');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this discipline record?')) return;
    try {
      await api.delete(`/discipline/${id}`);
      setRecords((prev) => prev.filter((r) => r.id !== id));
    } catch {
      setError('Failed to delete record');
    }
  };

  if (loading) return <div className="p-6 text-slate-500">Loading discipline records...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const nameOf = (s: Student) => {
    if (s.userId && typeof s.userId === 'object') return `${s.userId.firstName} ${s.userId.lastName}`.trim() || s.id;
    return s.id;
  };

  const studentName = (r: Discipline) => {
    if (r.studentId && typeof r.studentId === 'object') {
      const s = r.studentId;
      return typeof s.userId === 'object' ? `${s.userId.firstName} ${s.userId.lastName}` : s.id;
    }
    return r.studentId;
  };

  const tradeOf = (r: Discipline) => {
    if (r.studentId && typeof r.studentId === 'object') {
      const s = r.studentId;
      if (s.departmentId && typeof s.departmentId === 'object') return s.departmentId.name;
      return s.department?.name || '-';
    }
    return '-';
  };

  const deductedByStudent = (studentId: string) =>
    records
      .filter((r) => (typeof r.studentId === 'object' ? r.studentId.id : r.studentId) === studentId)
      .reduce((sum, r) => sum + (r.marksDeducted || 0), 0);

  const remainingFor = (studentId: string) => {
    const remaining = Math.max(0, DISCIPLINE_TOTAL - deductedByStudent(studentId));
    const color = remaining <= 50 ? 'text-red-600' : remaining <= 100 ? 'text-amber-600' : 'text-emerald-600';
    return <span className={`font-medium ${color}`}>{remaining}</span>;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ClipboardList}
        title="Discipline"
        subtitle="Record & manage discipline incidents"
        actions={
          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors"
          >
            <Plus size={18} />
            Record Incident
          </button>
        }
      />

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Student</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Level</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Trade</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Incident</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Severity</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Marks Deducted</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Remaining</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Date</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {records.map((r) => {
                const studentId = typeof r.studentId === 'object' ? r.studentId.id : r.studentId;
                if (!studentId) return null;
                const studentLevel = typeof r.studentId === 'object' ? (r.studentId.level || '-') : '-';
                return (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="p-4 text-sm font-medium text-slate-900">{studentName(r)}</td>
                    <td className="p-4 text-sm text-slate-600">{studentLevel}</td>
                    <td className="p-4 text-sm text-slate-600">{tradeOf(r)}</td>
                    <td className="p-4 text-sm text-slate-600">{r.incident}</td>
                    <td className="p-4 text-sm text-slate-600">{r.severity || '-'}</td>
                    <td className="p-4">
                      <span className="inline-flex items-center text-xs font-medium text-red-700 bg-red-50 px-2.5 py-1 rounded-full">
                        -{r.marksDeducted || 0}
                      </span>
                    </td>
                    <td className="p-4 text-sm">{remainingFor(studentId)} / {DISCIPLINE_TOTAL}</td>
                    <td className="p-4 text-sm text-slate-600">{new Date(r.date).toLocaleDateString()}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => openEdit(r)}
                          className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors"
                        >
                          <Edit2 size={16} /> Edit
                        </button>
                        <button
                          onClick={() => handleDelete(r.id)}
                          className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors"
                        >
                          <Trash2 size={16} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {records.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-4 text-center text-sm text-slate-500">No incidents recorded</td>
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
              <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit Incident' : 'Record Incident'}</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Student</label>
                <select
                  required
                  value={form.studentId}
                  disabled={!!editing}
                  onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:bg-slate-100"
                >
                  <option value="">Select student</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>{nameOf(s)} ({s.level || '-'})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Incident</label>
                <input
                  required
                  value={form.incident}
                  onChange={(e) => setForm({ ...form, incident: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Severity</label>
                  <select
                    value={form.severity}
                    onChange={(e) => setForm({ ...form, severity: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="MINOR">Minor</option>
                    <option value="MODERATE">Moderate</option>
                    <option value="SERIOUS">Serious</option>
                    <option value="MAJOR">Major</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Marks Deducted</label>
                  <input
                    type="number"
                    min="0"
                    max={DISCIPLINE_TOTAL}
                    value={form.marksDeducted}
                    onChange={(e) => setForm({ ...form, marksDeducted: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Action Taken</label>
                  <input
                    value={form.action}
                    onChange={(e) => setForm({ ...form, action: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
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
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editing ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
