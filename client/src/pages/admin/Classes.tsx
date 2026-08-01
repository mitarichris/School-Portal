import { useState, useEffect } from 'react';
import api from '../../api/client';
import { LayoutGrid, Plus, Edit2, Trash2, X } from 'lucide-react';
import type { Class, Department } from '../../types';

interface FormData {
  name: string;
  departmentId: string;
}

const emptyForm: FormData = { name: '', departmentId: '' };

export default function Classes() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [trades, setTrades] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Class | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);

  const fetchTrades = async () => {
    try {
      const res = await api.get('/departments');
      setTrades(res.data.departments || []);
    } catch { /* departments fetch failed silently */ }
  };

  const fetchClasses = async () => {
    try {
      const res = await api.get('/classes');
      setClasses(res.data.classes || []);
    } catch {
      setError('Failed to load classes');
    }
  };

  useEffect(() => {
    const init = async () => {
      await Promise.all([fetchClasses(), fetchTrades()]);
      setLoading(false);
    };
    init();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (c: Class) => {
    setEditing(c);
    setForm({
      name: c.name,
      departmentId: c.departmentId && typeof c.departmentId === 'object' ? c.departmentId.id : (c.departmentId?.toString() || ''),
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: form.name,
        departmentId: form.departmentId || undefined,
      };
      if (editing) {
        await api.put(`/classes/${editing.id}`, payload);
      } else {
        await api.post('/classes', payload);
      }
      await fetchClasses();
      setShowForm(false);
      setEditing(null);
      setForm(emptyForm);
    } catch {
      setError(editing ? 'Failed to update class' : 'Failed to create class');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this class?')) return;
    try {
      await api.delete(`/classes/${id}`);
      setClasses((prev) => prev.filter((c) => c.id !== id));
    } catch {
      setError('Failed to delete class');
    }
  };

  if (loading) return <div className="p-6 text-slate-500">Loading classes...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <LayoutGrid className="text-indigo-600" size={28} />
          <h1 className="text-2xl font-bold text-slate-900">Classes</h1>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          <Plus size={18} />
          Add Class
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit Class' : 'Add Class'}</h2>
              <button onClick={() => { setShowForm(false); setEditing(null); }} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Class Name</label>
                <input type="text" required value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Trade</label>
                <select
                  value={form.departmentId}
                  onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select trade</option>
                  {trades.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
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
                <th className="text-left p-4 text-sm font-medium text-slate-500">Class Name</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Trade</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Students Count</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {classes.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">{c.name}</td>
                  <td className="p-4 text-sm text-slate-600">{c.departmentId && typeof c.departmentId === 'object' ? c.departmentId.name : '-'}</td>
                  <td className="p-4 text-sm text-slate-600">{c._count?.students ?? 0}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <button onClick={() => openEdit(c)}
                        className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 transition-colors">
                        <Edit2 size={16} /> Edit
                      </button>
                      <button onClick={() => handleDelete(c.id)}
                        className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors">
                        <Trash2 size={16} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {classes.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-sm text-slate-500">No classes found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
