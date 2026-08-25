import { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../../api/client';
import { CalendarCheck, CheckCircle2, XCircle, CalendarDays } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { useLanguage } from '../../context/LanguageContext';

const toISODate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const todayStr = () => toISODate(new Date());

const STATUSES: Record<string, { label: string; className: string }> = {
  PRESENT: { label: 'Present', className: 'text-green-700 bg-green-50 border-green-200' },
  ABSENT: { label: 'Absent', className: 'text-red-700 bg-red-50 border-red-200' },
  LATE: { label: 'Late', className: 'text-amber-700 bg-amber-50 border-amber-200' },
  LEAVE: { label: 'Leave', className: 'text-slate-700 bg-slate-50 border-slate-200' },
};

interface TodayInfo {
  record: { id: string; status: string; remarks?: string } | null;
  isWeekend: boolean;
  isDayOff: boolean;
  canMark: boolean;
}

interface AttendanceRecord {
  id: string;
  date: string;
  status: string;
  remarks?: string;
}

function getWeekDays(): { iso: string; short: string; dayNum: number }[] {
  const now = new Date();
  const monday = new Date(now);
  const diff = (now.getDay() + 6) % 7;
  monday.setDate(now.getDate() - diff);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return {
      iso: toISODate(d),
      short: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: d.getDate(),
    };
  });
}

export default function StaffSelfAttendance() {
  const { t } = useLanguage();
  const [todayInfo, setTodayInfo] = useState<TodayInfo | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const weekDays = useMemo(() => getWeekDays(), []);

  const loadData = useCallback(async () => {
    const res = await api.get('/staff-attendance/my');
    return { today: res.data.today as TodayInfo, records: res.data.records as AttendanceRecord[] };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await loadData();
        if (cancelled) return;
        setTodayInfo(data.today);
        setRecords(data.records);
      } catch {
        if (!cancelled) setError('Failed to load attendance data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [loadData]);

  const markAttendance = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const res = await api.post('/staff-attendance/self', { date: todayStr() });
      setMessage(res.data.message || 'Attendance marked successfully');
      const data = await loadData();
      setTodayInfo(data.today);
      setRecords(data.records);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Failed to mark attendance');
    } finally {
      setSaving(false);
    }
  };

  const dateMatches = (recordDate: string | undefined, selected: string) => {
    if (!recordDate) return false;
    const d = new Date(recordDate);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` === selected;
  };

  const recordForDate = records.find((r) => dateMatches(r.date, selectedDate));
  const selectedDateObj = new Date(`${selectedDate}T00:00:00`);
  const selectedIsWeekend = selectedDateObj.getDay() === 0 || selectedDateObj.getDay() === 6;

  const datePicker = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1">
        {weekDays.map((d) => (
          <button
            key={d.iso}
            onClick={() => setSelectedDate(d.iso)}
            className={`flex flex-col items-center px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              selectedDate === d.iso
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-white'
            }`}
          >
            <span>{d.short}</span>
            <span className={`text-[11px] ${selectedDate === d.iso ? 'text-sky-100' : 'text-slate-400'}`}>{d.dayNum}</span>
          </button>
        ))}
      </div>
      <div className="relative">
        <CalendarDays size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
          className="pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
        />
      </div>
    </div>
  );

  if (loading) return <div className="p-6 text-slate-500">{t('common.loading')}</div>;

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader icon={CalendarCheck} title={t('nav.myAttendance')} subtitle={t('dashboard.overview')} actions={datePicker} />

      <div className="bg-white rounded-xl shadow-sm p-5">
        {selectedIsWeekend && !recordForDate ? (
          <div className="flex items-center gap-2 p-4 bg-slate-50 rounded-lg text-slate-600 text-sm">
            <XCircle size={18} className="text-slate-400" />
            {new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}{' '}
            is a weekend. No attendance required.
          </div>
        ) : recordForDate ? (
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${
                STATUSES[recordForDate.status]?.className || 'text-slate-700 bg-slate-50 border-slate-200'
              }`}
            >
              <CheckCircle2 size={15} className="mr-1.5" />
              {STATUSES[recordForDate.status]?.label || recordForDate.status}
            </span>
            <p className="text-sm text-slate-600">
              Attendance marked on{' '}
              <strong>
                {new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </strong>
              {recordForDate.remarks ? ` - ${recordForDate.remarks}` : ''}
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-2 p-4 bg-amber-50 rounded-lg text-amber-700 text-sm">
            <XCircle size={18} className="text-amber-500" />
            No attendance marked on{' '}
            {new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}.
          </div>
        )}
      </div>

      {!loading && selectedDate === todayStr() && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Today's Attendance</h2>

          {todayInfo?.isWeekend && (
            <div className="flex items-center gap-2 p-4 bg-slate-50 rounded-lg text-slate-600 text-sm">
              <XCircle size={18} className="text-slate-400" />
              Today is a weekend. No attendance required.
            </div>
          )}

          {todayInfo?.isDayOff && (
            <div className="flex items-center gap-2 p-4 bg-amber-50 rounded-lg text-amber-700 text-sm">
              <XCircle size={18} className="text-amber-500" />
              Today is a day off. No attendance required.
            </div>
          )}

          {todayInfo?.canMark && !todayInfo?.record && (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 p-4 bg-sky-50 rounded-lg text-sky-700 text-sm">
                <CalendarCheck size={18} className="text-sky-500" />
                You haven't marked your attendance yet.
              </div>
              <button
                onClick={markAttendance}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                <CheckCircle2 size={18} />
                {saving ? 'Marking...' : 'Mark Present'}
              </button>
            </div>
          )}

          {todayInfo?.record && (
            <div className="flex items-center gap-2 p-4 bg-green-50 rounded-lg text-green-700 text-sm">
              <CheckCircle2 size={18} className="text-green-500" />
              You are marked as <strong className="ml-1">{STATUSES[todayInfo.record.status]?.label || todayInfo.record.status}</strong> today.
            </div>
          )}
        </div>
      )}

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
      {message && <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm">{message}</div>}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">Attendance History</h2>
        </div>
        <div className="overflow-x-auto max-h-80 overflow-y-auto">
          <table className="w-full">
            <thead className="bg-slate-50 sticky top-0">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Date</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Status</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {records.map((r) => {
                const meta = STATUSES[r.status];
                return (
                  <tr key={r.id}>
                    <td className="p-4 text-sm text-slate-900">
                      {new Date(r.date).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td className="p-4">
                      {meta
                        ? <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.className}`}>{meta.label}</span>
                        : r.status}
                    </td>
                    <td className="p-4 text-sm text-slate-600">{r.remarks || '-'}</td>
                  </tr>
                );
              })}
              {records.length === 0 && (
                <tr><td colSpan={3} className="p-6 text-center text-sm text-slate-500">No attendance records yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
