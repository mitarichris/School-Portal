import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { CalendarOff, Send, Clock, CheckCircle2, XCircle, Trash2 } from 'lucide-react';

interface LeaveRequestItem {
  id: string;
  type: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  reason?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNote?: string;
  createdAt: string;
  reviewedAt?: string;
}

const LEAVE_TYPES = [
  'Annual leave',
  'Sick leave',
  'Special leave',
  'Unpaid leave',
  'Maternity leave',
  'Paternity leave',
  'Absence',
];

const formatDate = (value?: string) => {
  if (!value) return '-';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '-';
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`;
};

const statusStyle: Record<string, { className: string; icon: React.ReactNode }> = {
  PENDING: { className: 'bg-amber-100 text-amber-800', icon: <Clock size={13} /> },
  APPROVED: { className: 'bg-emerald-100 text-emerald-800', icon: <CheckCircle2 size={13} /> },
  REJECTED: { className: 'bg-red-100 text-red-800', icon: <XCircle size={13} /> },
};

export default function LeaveRequest({ embedded = false }: { embedded?: boolean }) {
  const [type, setType] = useState(LEAVE_TYPES[0]);
  const [firstDay, setFirstDay] = useState('');
  const [lastDay, setLastDay] = useState('');
  const [reason, setReason] = useState('');
  const [daysCount, setDaysCount] = useState<number | null>(null);
  const [items, setItems] = useState<LeaveRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const submittingRef = useRef(false);
  const clientRequestIdRef = useRef<string>(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/leave-requests/my');
      setItems(res.data.leaveRequests || []);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Failed to load leave requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!firstDay || !lastDay || lastDay < firstDay) { setDaysCount(null); return; }
    let active = true;
    api.get('/leave-requests/preview', { params: { startDate: firstDay, endDate: lastDay } })
      .then((res) => { if (active) setDaysCount(res.data.daysCount ?? null); })
      .catch(() => { if (active) setDaysCount(null); });
    return () => { active = false; };
  }, [firstDay, lastDay]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setError('');
    setSuccess('');
    if (!firstDay || !lastDay) { setError('First day and last day are required'); return; }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await api.post('/leave-requests', {
        type,
        startDate: firstDay,
        endDate: lastDay,
        reason,
        clientRequestId: clientRequestIdRef.current,
      });
      setSuccess('Leave request sent to the admin office.');
      setFirstDay('');
      setLastDay('');
      setReason('');
      clientRequestIdRef.current = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      await load();
    } catch (err: unknown) {
      const e2 = err as { response?: { data?: { message?: string } } };
      setError(e2?.response?.data?.message || 'Failed to send leave request');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleWithdraw = async (id: string) => {
    if (!window.confirm('Withdraw this pending leave request?')) return;
    setError('');
    try {
      await api.delete(`/leave-requests/${id}`);
      await load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Failed to withdraw request');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={CalendarOff}
        title="Request Leave"
        subtitle="Sundays and public holidays are not counted. Admin office approves or rejects the request."
        compact={embedded}
      />

      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}
      {success && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-sm">{success}</div>}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {LEAVE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">First day</label>
            <input
              type="date"
              value={firstDay}
              onChange={(e) => setFirstDay(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Last day</label>
            <input
              type="date"
              value={lastDay}
              min={firstDay || undefined}
              onChange={(e) => setLastDay(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Reason (optional)</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            {daysCount !== null
              ? <span className="font-medium text-sky-700">{daysCount} day{daysCount === 1 ? '' : 's'} counted</span>
              : 'Choose first and last day to see counted days'}
            <span className="text-slate-400"> · Sundays and public holidays are not counted</span>
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 bg-sky-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-sky-700 disabled:opacity-50"
          >
            <Send size={15} /> {submitting ? 'Sending...' : 'Send the request'}
          </button>
        </div>
      </form>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">My Leave Requests</h2>
        </div>
        {loading && <div className="px-6 py-6 text-sm text-slate-500">Loading...</div>}
        {!loading && items.length === 0 && <div className="px-6 py-6 text-sm text-slate-500">No leave requests yet.</div>}
        <div className="divide-y divide-slate-100">
          {items.map((item) => {
            const st = statusStyle[item.status] || statusStyle.PENDING;
            return (
              <div key={item.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-slate-900 text-sm">{item.type}</span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${st.className}`}>{st.icon}{item.status}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {formatDate(item.startDate)} – {formatDate(item.endDate)} · <span className="font-medium">{item.daysCount} day{item.daysCount === 1 ? '' : 's'}</span>
                  </p>
                  {item.reason && <p className="text-xs text-slate-500 mt-1">{item.reason}</p>}
                  {item.reviewNote && <p className="text-xs text-slate-500 mt-1">Admin note: {item.reviewNote}</p>}
                </div>
                {item.status === 'PENDING' && (
                  <button type="button" onClick={() => handleWithdraw(item.id)} className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-800">
                    <Trash2 size={14} /> Withdraw
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
