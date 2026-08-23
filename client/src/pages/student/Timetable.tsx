import { useState, useEffect, useMemo } from 'react';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { CalendarDays } from 'lucide-react';
import type { TimetableEntry } from '../../types';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const teacherName = (t: TimetableEntry['teacherId']) => {
  if (t && typeof t === 'object' && 'userId' in t) {
    const u = (t as { userId?: unknown }).userId;
    if (u && typeof u === 'object') {
      const o = u as { firstName?: string; lastName?: string };
      return `${o.firstName || ''} ${o.lastName || ''}`.trim() || '-';
    }
  }
  return '-';
};

export default function StudentTimetable() {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDay, setSelectedDay] = useState(() => {
    const idx = new Date().getDay();
    return idx >= 1 && idx <= 5 ? DAYS[idx - 1] : 'Monday';
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/timetables/student/me');
        if (!cancelled) setEntries(res.data.timetables || []);
      } catch {
        if (!cancelled) setError('Failed to load your timetable');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const dayEntries = useMemo(() => entries.filter((e) => e.day === selectedDay), [entries, selectedDay]);

  const periods = useMemo(() => {
    const set = new Map<string, { startTime: string; endTime: string }>();
    for (const e of dayEntries) set.set(e.startTime, { startTime: e.startTime, endTime: e.endTime });
    return Array.from(set.values()).sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [dayEntries]);

  const entryFor = (startTime: string) => dayEntries.find((e) => e.startTime === startTime);

  return (
    <div className="space-y-6">
      <PageHeader icon={CalendarDays} title="My Timetable" subtitle="Your weekly class schedule" />

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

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
                <th className="text-left p-4 text-sm font-medium text-slate-500">Teacher</th>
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
                    <td className="p-4 text-sm text-slate-700">{teacherName(entry.teacherId)}</td>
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
