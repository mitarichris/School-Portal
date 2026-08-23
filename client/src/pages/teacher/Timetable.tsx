import { useState, useEffect, useMemo } from 'react';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { CalendarDays, CalendarCheck, CheckCircle2, XCircle } from 'lucide-react';
import type { TimetableEntry } from '../../types';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

interface MyAttendanceToday {
  expected: boolean;
  sessions: { id: string; startTime: string; endTime: string; course: TimetableEntry['courseId'] }[];
  record: { id: string; status: string; term?: string; remarks?: string } | null;
}

const courseLabel = (c: TimetableEntry['courseId']) => {
  if (c && typeof c === 'object') return [c.code, c.name].filter(Boolean).join(' - ');
  return typeof c === 'string' ? c : '';
};

const deptInfo = (d: TimetableEntry['departmentId']) => {
  if (d && typeof d === 'object') return `${d.code} · ${d.name}`;
  return '-';
};

export default function TeacherTimetable() {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [today, setToday] = useState<MyAttendanceToday>({ expected: false, sessions: [], record: null });
  const [attLoading, setAttLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const [attError, setAttError] = useState('');
  const [attMessage, setAttMessage] = useState('');
  const [selectedDay, setSelectedDay] = useState(() => {
    const idx = new Date().getDay();
    return idx >= 1 && idx <= 5 ? DAYS[idx - 1] : 'Monday';
  });

  const loadAttendance = async () => {
    try {
      const res = await api.get('/teacher-attendance/my');
      setToday(res.data.today || { expected: false, sessions: [], record: null });
    } catch {
      setAttError('Failed to load your attendance status');
    } finally {
      setAttLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/timetables/me');
        if (!cancelled) setEntries(res.data.timetables || []);
      } catch {
        if (!cancelled) setError('Failed to load your timetable');
      } finally {
        if (!cancelled) setLoading(false);
      }
      await loadAttendance();
    })();
    return () => { cancelled = true; };
  }, []);

  const markToday = async () => {
    setMarking(true);
    setAttError('');
    setAttMessage('');
    try {
      const d = new Date();
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      await api.post('/teacher-attendance/self', { date: dateStr });
      setAttMessage('Attendance marked. Admin and DOS can now see it.');
      await loadAttendance();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setAttError(e?.response?.data?.message || 'Failed to mark attendance');
    } finally {
      setMarking(false);
    }
  };

  const dayEntries = useMemo(() => entries.filter((e) => e.day === selectedDay), [entries, selectedDay]);

  const periods = useMemo(() => {
    const set = new Map<string, { startTime: string; endTime: string }>();
    for (const e of dayEntries) set.set(e.startTime, { startTime: e.startTime, endTime: e.endTime });
    return Array.from(set.values()).sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [dayEntries]);

  const entryFor = (startTime: string) => dayEntries.find((e) => e.startTime === startTime);

  return (
    <div className="space-y-6">
      <PageHeader icon={CalendarDays} title="My Timetable" subtitle="Your weekly schedule" />

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
      {attError && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{attError}</div>}
      {attMessage && <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm">{attMessage}</div>}

      <div className="bg-white rounded-xl shadow-sm p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <CalendarCheck size={20} className="text-sky-600" />
          <div>
            <p className="text-sm font-medium text-slate-900">Today's Attendance</p>
            {attLoading ? (
              <p className="text-sm text-slate-500">Loading...</p>
            ) : !today.expected ? (
              <p className="text-sm text-slate-500">You have no scheduled sessions today.</p>
            ) : today.record ? (
              <p className="text-sm text-green-700 font-medium">Marked as {today.record.status} today.</p>
            ) : (
              <p className="text-sm text-amber-600 font-medium">You are expected to work today. Please mark your attendance.</p>
            )}
            {!attLoading && today.expected && today.sessions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {today.sessions.map((s) => (
                  <span key={s.id} className="text-xs px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-100">
                    {s.startTime} · {courseLabel(s.course)}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        {!attLoading && today.expected && !today.record && (
          <button
            onClick={markToday}
            disabled={marking}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50"
          >
            <CheckCircle2 size={16} />
            {marking ? 'Marking...' : 'Mark Attended Today'}
          </button>
        )}
        {!attLoading && today.expected && today.record && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-50 text-green-700 text-sm font-medium border border-green-200">
            <CheckCircle2 size={16} /> Present
          </span>
        )}
        {!attLoading && !today.expected && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 text-slate-500 text-sm font-medium border border-slate-200">
            <XCircle size={16} /> No sessions
          </span>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="flex items-center gap-2 flex-wrap">
          {DAYS.map((d) => (
            <button
              key={d}
              onClick={() => setSelectedDay(d)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                selectedDay === d
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-6 text-slate-500">Loading timetable...</div>
      ) : dayEntries.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-6 text-center text-slate-500">
          No sessions on {selectedDay}.
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500 w-36">Time</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Course</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Class</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {periods.map((p) => {
                const entry = entryFor(p.startTime);
                if (!entry) return null;
                const course = entry.courseId && typeof entry.courseId === 'object' ? entry.courseId : null;
                const code = course?.code || '-';
                const name = course?.name || '';
                return (
                  <tr key={p.startTime} className="hover:bg-slate-50">
                    <td className="p-4 text-sm font-medium text-slate-700 whitespace-nowrap">
                      {p.startTime} - {p.endTime}
                    </td>
                    <td className="p-4">
                      <span className="inline-block px-2.5 py-1 rounded-full bg-sky-50 text-sky-800 text-sm font-semibold border border-sky-100">
                        {code}
                      </span>
                      <span className="text-sm text-slate-600 ml-2">{name}</span>
                    </td>
                    <td className="p-4 text-sm text-slate-600">{deptInfo(entry.departmentId)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
