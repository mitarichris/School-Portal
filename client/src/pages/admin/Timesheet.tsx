import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { CalendarDays, Clock, BookOpen, Users } from 'lucide-react';

interface TimesheetDay {
  date: string;
  label: string;
  clockIn?: string;
  breakIn?: string;
  breakOut?: string;
  clockOut?: string;
  workedMinutes: number;
  workedLabel: string;
  isPublicHoliday: boolean;
  isWeekend: boolean;
  holidayReason?: string;
}

interface TimesheetJournalEntry { type: 'IN' | 'BREAK' | 'BACK' | 'OUT'; label: string; at: string; date: string; }
interface TimesheetData {
  month: string;
  totals: { workedMinutes: number; workedLabel: string; expectedMinutes: number; expectedLabel: string; balanceMinutes: number; balanceLabel: string; daysWorked: number; publicHolidays: number; };
  days: TimesheetDay[];
  journal: TimesheetJournalEntry[];
}
interface StaffUser { id: string; firstName: string; lastName: string; role: string; }
interface TeacherRow { id: string; userId?: { firstName: string; lastName: string } }

const monthNow = () => new Date().toISOString().slice(0, 7);
const journalColor: Record<string, string> = { IN: 'bg-emerald-100 text-emerald-700', BREAK: 'bg-amber-100 text-amber-700', BACK: 'bg-sky-100 text-sky-700', OUT: 'bg-slate-100 text-slate-700' };

export default function AdminTimesheet({ embedded = false }: { embedded?: boolean }) {
  const [params] = useSearchParams();
  const [month, setMonth] = useState(monthNow());
  const [mode, setMode] = useState<'staff' | 'teacher'>('staff');
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [teachers, setTeachers] = useState<TeacherRow[]>([]);
  const [selected, setSelected] = useState('');
  const [data, setData] = useState<TimesheetData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [sRes, tRes] = await Promise.all([
          api.get('/users'),
          api.get('/teachers'),
        ]);
        const staffUsers = ((sRes.data.users || []) as Array<{ _id?: string; id?: string; firstName: string; lastName: string; role: string }>)
          .filter((u) => ['DOS', 'DOD', 'BURSAR'].includes(u.role))
          .map((u) => ({ ...u, id: u.id || u._id || '' }));
        setStaff(staffUsers);
        const t = ((tRes.data.teachers || []) as Array<{ _id?: string; id?: string; userId?: { firstName: string; lastName: string } }>)
          .map((x) => ({ id: x.id || x._id || '', userId: x.userId }));
        setTeachers(t);
        const qMode = params.get('mode');
        const qId = params.get('id') || '';
        if (qMode === 'teacher') { setMode('teacher'); if (qId) setSelected(qId); else if (t[0]) setSelected(t[0].id); }
        else { if (qId) { setSelected(qId); setMode('staff'); } else if (staffUsers[0]) setSelected(staffUsers[0].id); }
      } catch { /* ignore */ }
    })();
  }, [params]);

  useEffect(() => {
    if (mode === 'staff' && selected && !staff.find((s) => s.id === selected)) setSelected(staff[0]?.id || '');
    if (mode === 'teacher' && selected && !teachers.find((t) => t.id === selected)) setSelected(teachers[0]?.id || '');
    if (!selected) setSelected(mode === 'staff' ? (staff[0]?.id || '') : (teachers[0]?.id || ''));
  }, [mode, staff, teachers, selected]);

  const load = useCallback(async () => {
    if (!selected) { setData(null); return; }
    setLoading(true); setError('');
    try {
      if (mode === 'staff') {
        const res = await api.get('/staff-attendance/timesheet', { params: { month, userId: selected } });
        setData(res.data.timesheet as TimesheetData);
      } else {
        const res = await api.get('/teacher-attendance/timesheet', { params: { month, teacherId: selected } });
        setData(res.data.timesheet as TimesheetData);
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Failed to load timesheet'); setData(null);
    } finally { setLoading(false); }
  }, [mode, month, selected]);

  useEffect(() => { load(); }, [load]);

  const selectedLabel = useMemo(() => {
    if (mode === 'staff') { const u = staff.find((s) => s.id === selected); return u ? `${u.firstName} ${u.lastName} (${u.role})` : ''; }
    const t = teachers.find((x) => x.id === selected);
    return t?.userId ? `${t.userId.firstName} ${t.userId.lastName}` : '';
  }, [mode, staff, teachers, selected]);

  return (
    <div className="space-y-6">
      <PageHeader icon={CalendarDays} title="Staff Timesheets" subtitle="Monthly QR attendance totals, days and journal" compact={embedded} actions={(
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
      )} />

      <div className="bg-white rounded-xl shadow-sm p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
          <select value={mode} onChange={(e) => { setMode(e.target.value as 'staff' | 'teacher'); setSelected(''); }} className="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="staff">Staff (DOS/DOD/Bursar)</option>
            <option value="teacher">Teacher</option>
          </select>
        </div>
        <div className="min-w-[220px]">
          <label className="block text-xs font-medium text-slate-600 mb-1">Person</label>
          <select value={selected} onChange={(e) => setSelected(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            {mode === 'staff' ? staff.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.role})</option>) : teachers.map((t) => {
              const name = t.userId ? `${t.userId.firstName} ${t.userId.lastName}` : t.id; return <option key={t.id} value={t.id}>{name}</option>;
            })}
          </select>
        </div>
        {selectedLabel && <div className="text-sm text-slate-600 flex items-center gap-2 pb-2"><Users size={16} className="text-slate-400" />{selectedLabel}</div>}
      </div>

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
      {loading && <div className="p-6 text-slate-500 bg-white rounded-xl shadow-sm">Loading timesheet...</div>}

      {!loading && data && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { label: 'Worked', value: data.totals.workedLabel, tone: 'text-sky-700' },
              { label: 'Expected', value: data.totals.expectedLabel, tone: 'text-slate-900' },
              { label: 'Balance', value: data.totals.balanceLabel, tone: data.totals.balanceMinutes >= 0 ? 'text-green-700' : 'text-red-700' },
              { label: 'Days Worked', value: String(data.totals.daysWorked), tone: 'text-slate-900' },
              { label: 'Public Holidays', value: String(data.totals.publicHolidays), tone: 'text-amber-700' },
            ].map((c) => (
              <div key={c.label} className="bg-white rounded-xl shadow-sm p-4">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{c.label}</p>
                <p className={`text-2xl font-bold mt-1 ${c.tone}`}>{c.value}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2"><Clock size={18} className="text-slate-500" /><h2 className="text-lg font-semibold text-slate-900">Day by Day</h2></div>
            <div className="divide-y divide-slate-100">
              {data.days.map((d) => {
                const hasScan = !!d.clockIn;
                return (
                  <div key={d.date} className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 ${d.isWeekend ? 'bg-slate-50/60' : ''}`}>
                    <div className="w-40 shrink-0">
                      <p className="text-sm font-medium text-slate-900">{d.label}</p>
                      {d.isPublicHoliday && <p className="text-xs text-amber-700 mt-0.5">Public holiday{d.holidayReason ? ` - ${d.holidayReason}` : ''}</p>}
                      {d.isWeekend && !d.isPublicHoliday && <p className="text-xs text-slate-400 mt-0.5">Weekend</p>}
                    </div>
                    <div className="flex-1 text-sm text-slate-700">{d.isPublicHoliday && !hasScan ? <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 text-xs font-medium border border-amber-100">Public holiday</span> : hasScan ? <span>{d.clockIn} – {d.clockOut || '...'}</span> : <span className="text-slate-400">-</span>}</div>
                    <div className="w-24 text-sm font-semibold text-slate-900 sm:text-right">{hasScan || d.workedMinutes > 0 ? d.workedLabel : <span className="text-slate-300 font-normal">-</span>}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2"><BookOpen size={18} className="text-slate-500" /><h2 className="text-lg font-semibold text-slate-900">Journal</h2></div>
            <div className="divide-y divide-slate-100">
              {data.journal.length === 0 && <div className="px-6 py-6 text-sm text-slate-500">No scans recorded this month.</div>}
              {data.journal.map((j, i) => (
                <div key={`${j.at}-${i}`} className="px-6 py-3 flex items-center gap-3 text-sm">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${journalColor[j.type] || 'bg-slate-100 text-slate-700'}`}>{j.label}</span>
                  <span className="text-slate-500">school</span><span className="text-slate-400">·</span><span className="text-slate-500">site poster</span>
                  <span className="ml-auto text-slate-700 font-medium">{j.date}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
