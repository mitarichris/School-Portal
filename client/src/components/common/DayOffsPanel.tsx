import { useState, useEffect } from 'react';
import api from '../../api/client';
import { Sun, Trash2, Plus } from 'lucide-react';
import type { DayOff } from '../../types';

interface DayOffsPanelProps {
  admin?: boolean;
}

export default function DayOffsPanel({ admin = false }: DayOffsPanelProps) {
  const [dayOffs, setDayOffs] = useState<DayOff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ date: new Date().toISOString().split('T')[0], reason: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/attendance/dayoff');
        if (!cancelled) setDayOffs(res.data.dayOffs || []);
      } catch {
        if (!cancelled) setError('Failed to load day offs');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.date) return;
    setSaving(true);
    setError('');
    try {
      const res = await api.post('/attendance/dayoff', { date: form.date, reason: form.reason || undefined });
      setDayOffs((prev) => [res.data.dayOff, ...prev]);
      setForm((prev) => ({ ...prev, reason: '' }));
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Failed to create day off');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Delete this day off?')) return;
    try {
      await api.delete(`/attendance/dayoff/${id}`);
      setDayOffs((prev) => prev.filter((d) => d.id !== id));
    } catch {
      setError('Failed to delete day off');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex items-center gap-2">
        <Sun size={18} className="text-sky-600" />
        <h2 className="text-lg font-semibold text-slate-900">Days Off</h2>
      </div>
      {admin && (
        <form onSubmit={create} className="p-4 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
            <input
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Reason</label>
            <input
              type="text"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors disabled:opacity-50"
            >
              <Plus size={16} />
              {saving ? 'Adding...' : 'Add'}
            </button>
          </div>
        </form>
      )}
      {error && <div className="px-4 pt-3 text-sm text-red-600">{error}</div>}
      {loading ? (
        <div className="p-4 text-sm text-slate-500">Loading...</div>
      ) : (
        <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
          {dayOffs.map((d) => (
            <li key={d.id} className="p-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900">
                  {new Date(d.date).toLocaleDateString()}
                </p>
                <p className="text-xs text-slate-500">{d.reason || 'No reason'}</p>
              </div>
              {admin && (
                <button
                  onClick={() => remove(d.id)}
                  className="text-slate-400 hover:text-red-600 transition-colors shrink-0"
                  aria-label="Delete day off"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </li>
          ))}
          {dayOffs.length === 0 && <li className="p-4 text-sm text-slate-500">No days off set</li>}
        </ul>
      )}
    </div>
  );
}
