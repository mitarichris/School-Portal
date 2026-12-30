import { useState, useEffect, useCallback } from 'react';
import api from '../../api/client';
import { CalendarCheck, Users, UserCheck } from 'lucide-react';
import type { Teacher as TeacherType, Course } from '../../types';

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const STATUSES: Record<string, { label: string; className: string }> = {
  PRESENT: { label: 'Present', className: 'text-green-700 bg-green-50 border-green-200' },
  ABSENT: { label: 'Absent', className: 'text-red-700 bg-red-50 border-red-200' },
  LATE: { label: 'Late', className: 'text-amber-700 bg-amber-50 border-amber-200' },
  LEAVE: { label: 'Leave', className: 'text-slate-700 bg-slate-50 border-slate-200' },
};

const teacherName = (t: TeacherType | undefined | string): string => {
  if (t && typeof t === 'object' && t.userId && typeof t.userId === 'object') {
    return `${t.userId.firstName} ${t.userId.lastName}`.trim();
  }
  return '-';
};

const courseName = (c: Course | undefined | string): string => {
  if (c && typeof c === 'object') return [c.code, c.name].filter(Boolean).join(' - ') || '-';
  return typeof c === 'string' ? c : '-';
};

interface ClockRecord {
  id: string;
  status: string;
  remarks?: string;
  workStatus?: string;
  clockInAt?: string;
  breakInAt?: string;
  breakOutAt?: string;
  clockOutAt?: string;
}

interface TeacherEntry {
  teacherId: string;
  teacher: TeacherType;
  sessions: Array<{ course: Course; startTime: string; endTime: string }>;
  record: ClockRecord | null;
}

interface StaffEntry {
  userId: string;
  user: { id: string; firstName: string; lastName: string; email: string; role: string };
  record: ClockRecord | null;
}

const timeStr = (v?: string) => v ? new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-';

const ClockTimes = ({ record }: { record: ClockRecord | null }) => {
  if (!record?.clockInAt) return <span className="text-sm text-slate-600">{record?.remarks || '-'}</span>;
  return (
    <div className="text-xs text-slate-600 space-y-0.5">
      <p>In: <strong>{timeStr(record.clockInAt)}</strong> · Break: {timeStr(record.breakInAt)} - {timeStr(record.breakOutAt)} · Out: <strong>{timeStr(record.clockOutAt)}</strong></p>
      {record.workStatus && <p className="text-slate-400">{record.workStatus.replace('_', ' ')}</p>}
    </div>
  );
};

export default function AdminStaffAttendance({ embedded = false }: { embedded?: boolean }) {
  const [date, setDate] = useState(todayStr());
  const [teachers, setTeachers] = useState<TeacherEntry[]>([]);
  const [staff, setStaff] = useState<StaffEntry[]>([]);
  const [staffMessage, setStaffMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadTeacherData = useCallback(async () => {
    const res = await api.get('/teacher-attendance/expected', { params: { date } });
    return res.data.expected as TeacherEntry[];
  }, [date]);

  const loadStaffData = useCallback(async () => {
    const res = await api.get('/staff-attendance/expected', { params: { date } });
    return { expected: res.data.expected as StaffEntry[], message: res.data.message as string | undefined };
  }, [date]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [tData, sData] = await Promise.all([loadTeacherData(), loadStaffData()]);
        if (cancelled) return;
        setTeachers(tData);
        setStaff(sData.expected);
        setStaffMessage(sData.message || '');
      } catch {
        if (!cancelled) setError('Failed to load attendance data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [loadTeacherData, loadStaffData]);

  const teacherTotal = teachers.length;
  const teacherMarked = teachers.filter((e) => e.record?.status).length;
  const staffTotal = staff.length;
  const staffMarked = staff.filter((e) => e.record?.status).length;

  const StatusBadge = ({ status }: { status: string }) => {
    const meta = STATUSES[status];
    return meta
      ? <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.className}`}>{meta.label}</span>
      : <span className="text-xs text-slate-400">Not marked</span>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        {!embedded && (
          <div className="flex items-center gap-3">
            <CalendarCheck className="text-sky-600" size={28} />
            <h1 className="text-2xl font-bold text-slate-900">Staff Attendance</h1>
          </div>
        )}
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
      </div>

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-sm text-slate-500">Teachers expected</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{teacherTotal}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-sm text-slate-500">Teachers marked</p>
          <p className="text-2xl font-bold text-green-600 mt-1">{teacherMarked}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-sm text-slate-500">Staff expected</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{staffTotal}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-sm text-slate-500">Staff marked</p>
          <p className="text-2xl font-bold text-green-600 mt-1">{staffMarked}</p>
        </div>
      </div>

      {staffMessage && (
        <div className="bg-amber-50 border border-amber-200 text-amber-700 px-4 py-3 rounded-lg text-sm">{staffMessage}</div>
      )}

      {loading && <div className="p-6 text-center text-sm text-slate-500 bg-white rounded-xl shadow-sm">Loading...</div>}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
          <UserCheck size={18} className="text-slate-500" />
          <h2 className="text-lg font-semibold text-slate-900">Teachers</h2>
        </div>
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
              {teachers.map((e) => (
                <tr key={e.teacherId}>
                  <td className="p-4 text-sm font-medium text-slate-900 whitespace-nowrap">{teacherName(e.teacher)}</td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1.5">
                      {e.sessions.map((s, i) => (
                        <span key={i} className="px-2 py-1 rounded-md bg-slate-100 text-xs text-slate-700">
                          {courseName(s.course)} {s.startTime}-{s.endTime}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-4">
                    {e.record ? <StatusBadge status={e.record.status} /> : <span className="text-xs text-slate-400">Not marked</span>}
                  </td>
                  <td className="p-4"><ClockTimes record={e.record} /></td>
                </tr>
              ))}
              {!loading && teachers.length === 0 && (
                <tr><td colSpan={4} className="p-6 text-center text-sm text-slate-500">No teachers have sessions on this day.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
          <Users size={18} className="text-slate-500" />
          <h2 className="text-lg font-semibold text-slate-900">Staff (DOS / DOD / Bursar)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Name</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Role</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Status</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {staff.map((e) => (
                <tr key={e.userId}>
                  <td className="p-4 text-sm font-medium text-slate-900 whitespace-nowrap">
                    {e.user.firstName} {e.user.lastName}
                  </td>
                  <td className="p-4 text-sm text-slate-600">{e.user.role}</td>
                  <td className="p-4">
                    {e.record ? <StatusBadge status={e.record.status} /> : <span className="text-xs text-slate-400">Not marked</span>}
                  </td>
                  <td className="p-4"><ClockTimes record={e.record} /></td>
                </tr>
              ))}
              {!loading && staff.length === 0 && !staffMessage && (
                <tr><td colSpan={4} className="p-6 text-center text-sm text-slate-500">No staff members found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
