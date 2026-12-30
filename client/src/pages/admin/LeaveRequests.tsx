import { useCallback, useEffect, useState } from 'react';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { CalendarOff, CheckCircle2, XCircle, Clock } from 'lucide-react';

interface LeaveRequestItem {
  id: string;
  userId: string;
  userName?: string;
  userRole?: string;
  type: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  reason?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNote?: string;
  reviewedAt?: string;
  createdAt: string;
}

const formatDate = (value?: string) => {
  if (!value) return '-';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '-';
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`;
};

const statusStyle: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-red-100 text-red-800',
};

export default function AdminLeaveRequests({ embedded = false }: { embedded?: boolean }) {
  const [items, setItems] = useState<LeaveRequestItem[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/leave-requests', { params: filter ? { status: filter } : {} });
      setItems(res.data.leaveRequests || []);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Failed to load leave requests');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const review = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setBusyId(id);
    setError('');
    try {
      await api.put(`/leave-requests/${id}/status`, { status });
      await load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Failed to update leave request');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={CalendarOff}
        title="Leave Requests"
        subtitle="Review, approve or reject staff and teacher leave requests"
        compact={embedded}
        actions={(
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
            <option value="">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        )}
      />

      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}
      {loading && <div className="p-6 text-slate-500 bg-white rounded-xl shadow-sm">Loading leave requests...</div>}
      {!loading && items.length === 0 && <div className="p-6 text-slate-500 bg-white rounded-xl shadow-sm">No leave requests found.</div>}

      <div className="divide-y divide-slate-100 bg-white rounded-xl shadow-sm overflow-hidden">
        {items.map((item) => (
          <div key={item.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-slate-900 text-sm">{item.userName || 'Unknown user'}</span>
                {item.userRole && <span className="text-xs text-slate-400">({item.userRole})</span>}
                <span className="text-xs text-slate-700 font-medium">{item.type}</span>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${statusStyle[item.status] || statusStyle.PENDING}`}>
                  {item.status === 'PENDING' ? <Clock size={12} /> : item.status === 'APPROVED' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                  {item.status}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {formatDate(item.startDate)} – {formatDate(item.endDate)} · <span className="font-medium">{item.daysCount} day{item.daysCount === 1 ? '' : 's'}</span>
                <span className="text-slate-400"> · Sundays & public holidays excluded</span>
              </p>
              {item.reason && <p className="text-xs text-slate-500 mt-1">Reason: {item.reason}</p>}
              {item.reviewNote && <p className="text-xs text-slate-500 mt-1">Admin note: {item.reviewNote}</p>}
            </div>
            {item.status === 'PENDING' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => review(item.id, 'APPROVED')}
                  className="inline-flex items-center gap-1 bg-emerald-600 text-white rounded-lg px-3 py-1.5 text-xs font-medium hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 size={14} /> Approve
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => review(item.id, 'REJECTED')}
                  className="inline-flex items-center gap-1 bg-red-600 text-white rounded-lg px-3 py-1.5 text-xs font-medium hover:bg-red-700 disabled:opacity-50"
                >
                  <XCircle size={14} /> Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
