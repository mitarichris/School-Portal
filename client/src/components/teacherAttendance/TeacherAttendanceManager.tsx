import { useState, useEffect, useCallback } from 'react';
import api from '../../api/client';
import { CalendarCheck } from 'lucide-react';
import type { Teacher } from '../../types';

interface ExpectedEntry {
  teacherId: string;
  teacher: Teacher;
  sessions: Array<{ course: string | { name?: string; code?: string; level?: string }; startTime: string; endTime: string }>;
  record: { id: string; status: string; term?: string; remarks?: string } | null;
}

const courseNameOf = (c: ExpectedEntry['sessions'][number]['course']): string => {
  if (c && typeof c === 'object') {
    return [c.code, c.name].filter(Boolean).join(' - ') || '-';
  }
  return typeof c === 'string' ? c : '-';
};

const STATUSES = [
  { value: 'PRESENT', label: 'Present', className: 'text-green-700 bg-green-50 border-green-200' },
  { value: 'ABSENT', label: 'Absent', className: 'text-red-700 bg-red-50 border-red-200' },
  { value: 'LATE', label: 'Late', className: 'text-amber-700 bg-amber-50 border-amber-200' },
  { value: 'LEAVE', label: 'Leave', className: 'text-slate-700 bg-slate-50 border-slate-200' },
];

const teacherNameOf = (t: Teacher | undefined | string): string => {
  if (t && typeof t === 'object' && t.userId && typeof t.userId === 'object') {
    return `${t.userId.firstName} ${t.userId.lastName}`.trim() || t.id;
  }
  return '-';
};

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function TeacherAttendanceManager() {
  const [date, setDate] = useState(todayStr());
  const [expected, setExpected] = useState<ExpectedEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    const res = await api.get('/teacher-attendance/expected', { params: { date } });
    return res.data.expected as ExpectedEntry[];
  }, [date]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const exp = await loadData();
        if (cancelled) return;
        setExpected(exp);
      } catch {
        if (!cancelled) setError('Failed to load attendance');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [loadData]);

  const total = expected.length;
  const marked = expected.filter((e) => e.record?.status).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CalendarCheck className="text-sky-600" size={28} />
          <h1 className="text-2xl font-bold text-slate-900">Teacher Attendance</h1>
        </div>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-sm text-slate-500">Teachers expected</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{total}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-sm text-slate-500">Marked</p>
          <p className="text-2xl font-bold text-sky-600 mt-1">{marked}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-sm text-slate-500">Not yet marked</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{total - marked}</p>
        </div>
      </div>

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Teacher</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Sessions</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Status</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {expected.map((e) => {
                const st = e.record?.status || '';
                const stMeta = STATUSES.find((s) => s.value === st);
                return (
                  <tr key={e.teacherId}>
                    <td className="p-4 text-sm font-medium text-slate-900 whitespace-nowrap">
                      {teacherNameOf(e.teacher)}
                    </td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-1.5">
                        {e.sessions.map((s, i) => (
                          <span key={i} className="px-2 py-1 rounded-md bg-slate-100 text-xs text-slate-700">
                            {courseNameOf(s.course)} {s.startTime}-{s.endTime}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-4">
                      {stMeta
                        ? <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium border ${stMeta.className}`}>{stMeta.label}</span>
                        : <span className="text-xs text-slate-400">Not marked</span>}
                    </td>
                    <td className="p-4 text-sm text-slate-600">
                      {e.record?.remarks || '-'}
                    </td>
                  </tr>
                );
              })}
              {expected.length === 0 && !loading && (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-sm text-slate-500">
                    No teachers have sessions on this day.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {loading && <div className="p-6 text-center text-sm text-slate-500">Loading...</div>}
      </div>

    </div>
  );
}
