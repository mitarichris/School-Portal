import { useState, useEffect, useCallback } from 'react';
import api from '../../api/client';
import TimetableManager from '../../components/timetable/TimetableManager';
import { UserCheck } from 'lucide-react';
import type { Teacher as TeacherType, Course } from '../../types';
import { useLanguage } from '../../context/LanguageContext';

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const ATTENDANCE_STYLES: Record<string, { label: string; className: string }> = {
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
  return '-';
};

interface TeacherAttendanceEntry {
  teacherId: string;
  teacher: TeacherType;
  sessions: Array<{ id: string; startTime: string; endTime: string; course: Course }>;
  record: { id: string; status: string; term?: string; remarks?: string } | null;
}

export default function DosTimetable() {
  const { t } = useLanguage();
  const [date, setDate] = useState(todayStr());
  const [teachers, setTeachers] = useState<TeacherAttendanceEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTeacherAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/teacher-attendance/expected', { params: { date } });
      setTeachers(res.data.expected || []);
    } catch {
      setTeachers([]);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    (async () => {
      await loadTeacherAttendance();
    })();
  }, [loadTeacherAttendance]);

  const totalExpected = teachers.length;
  const totalPresent = teachers.filter((e) => e.record?.status === 'PRESENT').length;
  const totalAbsent = teachers.filter((e) => e.record?.status === 'ABSENT').length;
  const totalNotMarked = teachers.filter((e) => !e.record).length;

  return (
    <div className="space-y-8">
      <TimetableManager canEdit />

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <UserCheck className="text-sky-600" size={24} />
            <h2 className="text-xl font-bold text-slate-900">Teacher Attendance</h2>
          </div>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl shadow-sm p-3">
            <p className="text-xs text-slate-500">Expected</p>
            <p className="text-xl font-bold text-slate-900">{totalExpected}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-3">
            <p className="text-xs text-slate-500">Present</p>
            <p className="text-xl font-bold text-green-600">{totalPresent}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-3">
            <p className="text-xs text-slate-500">Absent</p>
            <p className="text-xl font-bold text-red-600">{totalAbsent}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-3">
            <p className="text-xs text-slate-500">Not Marked</p>
            <p className="text-xl font-bold text-slate-400">{totalNotMarked}</p>
          </div>
        </div>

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
                {teachers.map((e) => {
                  const meta = e.record ? ATTENDANCE_STYLES[e.record.status] : null;
                  return (
                    <tr key={e.teacherId} className="hover:bg-slate-50">
                      <td className="p-4 text-sm font-medium text-slate-900 whitespace-nowrap">
                        {teacherName(e.teacher)}
                      </td>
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
                        {meta ? (
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.className}`}>
                            {meta.label}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Not marked</span>
                        )}
                      </td>
                      <td className="p-4 text-sm text-slate-600">{e.record?.remarks || '-'}</td>
                    </tr>
                  );
                })}
                {!loading && teachers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-sm text-slate-500">
                      No teachers have sessions on this day.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
