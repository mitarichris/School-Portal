import { useState, useEffect, useCallback } from 'react';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { useAuth } from '../../context/useAuth';
import { CalendarCheck, CheckSquare, X, Info } from 'lucide-react';
import type { Course, Attendance as AttendanceRecord, TimetableEntry } from '../../types';

interface RosterStudent {
  id: string;
  name: string;
  level: string;
  trade: string;
}

type RowStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function Attendance({ embedded = false }: { embedded?: boolean }) {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState('');
  const [todayCount, setTodayCount] = useState<number | null>(null);
  const [roster, setRoster] = useState<RosterStudent[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [statuses, setStatuses] = useState<Record<string, RowStatus>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [term, setTerm] = useState('1');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<AttendanceRecord | null>(null);
  const [editForm, setEditForm] = useState({ status: 'PRESENT' as RowStatus, remarks: '' });
  const [viewTab, setViewTab] = useState<'students' | 'mine'>('students');
  const [filterDate, setFilterDate] = useState('');
  const [myRecords, setMyRecords] = useState<AttendanceRecord[]>([]);

  const teacherId = user?.teacher?.id;

  const fetchCourses = useCallback(async () => {
    if (!teacherId) return;
    const res = await api.get('/timetables/me');
    const entries: TimetableEntry[] = res.data?.timetables || [];
    const todayName = DAY_NAMES[new Date().getDay()];
    const todaysEntries = entries.filter((e) => e.day === todayName);
    setTodayCount(todaysEntries.length);
    const byId = new Map<string, Course>();
    todaysEntries.forEach((e) => {
      const c = e.courseId;
      if (c && typeof c === 'object') {
        const id = String(c.id || '');
        if (id && !byId.has(id)) byId.set(id, c as Course);
      }
    });
    const allowed = Array.from(byId.values());
    setCourses(allowed);
    if (!courseId && allowed.length > 0) {
      setCourseId(allowed[0].id);
    }
  }, [teacherId, courseId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await fetchCourses();
      } catch {
        if (!cancelled) setError('Failed to load courses');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [fetchCourses]);

  const fetchCourseData = useCallback(async (id: string) => {
    const [rosterRes, recordsRes] = await Promise.all([
      api.get(`/courses/${id}/students`),
      api.get(`/attendance/course/${id}`),
    ]);
    setRoster(rosterRes.data.students || []);
    setRecords(recordsRes.data.records || []);
    const next: Record<string, RowStatus> = {};
    (rosterRes.data.students || []).forEach((s: RosterStudent) => { next[s.id] = 'PRESENT'; });
    setStatuses(next);
    setRemarks({});
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!courseId) return;
    (async () => {
      try {
        await fetchCourseData(courseId);
      } catch {
        if (!cancelled) setError('Failed to load course data');
      }
    })();
    return () => { cancelled = true; };
  }, [courseId, fetchCourseData]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/teacher-attendance/my');
        if (!cancelled) setMyRecords(res.data.records || []);
      } catch {
        if (!cancelled) setMyRecords([]);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleBulk = async () => {
    setError('');
    if (!courseId) { setError('Select a course first'); return; }
    setSaving(true);
    try {
      const records = roster.map((s) => ({
        studentId: s.id,
        status: statuses[s.id] || 'PRESENT',
        remarks: remarks[s.id] || undefined,
      }));
      const res = await api.post('/attendance/bulk', { records, courseId, date, term });
      setRecords((prev) => {
        const others = prev.filter((r) => r.courseId !== courseId || !r.date?.startsWith(date));
        const fresh = (res.data.records || []).map((r: AttendanceRecord) => ({ ...r, date, courseId }));
        return [...fresh, ...others];
      });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error?.response?.data?.message || 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (record: AttendanceRecord) => {
    setEditing(record);
    setEditForm({ status: record.status as RowStatus, remarks: record.remarks || '' });
  };

  const handleUpdate = async () => {
    if (!editing) return;
    try {
      const res = await api.put(`/attendance/${editing.id}`, {
        status: editForm.status,
        remarks: editForm.remarks || undefined,
      });
      setRecords((prev) => prev.map((r) => (r.id === editing.id ? { ...r, ...res.data.record } : r)));
      setEditing(null);
    } catch {
      setError('Failed to update attendance');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this attendance record?')) return;
    try {
      await api.delete(`/attendance/${id}`);
      setRecords((prev) => prev.filter((r) => r.id !== id));
    } catch {
      setError('Failed to delete attendance');
    }
  };

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      PRESENT: 'bg-emerald-100 text-emerald-700',
      ABSENT: 'bg-red-100 text-red-700',
      LATE: 'bg-amber-100 text-amber-700',
      EXCUSED: 'bg-blue-100 text-blue-700',
    };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${map[status] || 'bg-slate-100 text-slate-700'}`}>
        {status}
      </span>
    );
  };

  const rosterMap = new Map(roster.map((s) => [s.id, s]));

  const dateMatches = (recordDate: string | undefined, selected: string) => {
    if (!recordDate) return false;
    const d = new Date(recordDate);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` === selected;
  };

  const filteredRecords = filterDate ? records.filter((r) => dateMatches(r.date, filterDate)) : records;
  const filteredMine = filterDate ? myRecords.filter((r) => dateMatches(r.date, filterDate)) : myRecords;

  const studentName = (r: AttendanceRecord) => {
    const s = r.studentId && typeof r.studentId === 'object' ? r.studentId : undefined;
    if (s && typeof s.userId === 'object') return `${s.userId.firstName} ${s.userId.lastName}`;
    const raw = typeof r.studentId === 'string' ? r.studentId : s?.id;
    return rosterMap.get(raw || '')?.name || raw || '-';
  };

  const studentLevel = (r: AttendanceRecord) => {
    const s = r.studentId && typeof r.studentId === 'object' ? r.studentId : undefined;
    if (s?.level) return s.level;
    const raw = typeof r.studentId === 'string' ? r.studentId : s?.id;
    return rosterMap.get(raw || '')?.level || '-';
  };

  if (loading) return <div className="p-6 text-slate-500">Loading attendance...</div>;

  return (
    <div className="space-y-6">
      <PageHeader icon={CalendarCheck} title="Attendance" subtitle="Mark attendance & review past records" compact={embedded} />

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Take Attendance</h2>

        {todayCount !== null && (
          todayCount === 0 ? (
            <div className="flex items-center gap-2 p-3 bg-amber-50 text-amber-800 rounded-lg text-sm">
              <Info size={16} className="shrink-0" />
              You have no classes scheduled on your timetable today, so attendance cannot be marked.
            </div>
          ) : (
            <div className="flex items-center gap-2 p-3 bg-sky-50 text-sky-800 rounded-lg text-sm">
              <Info size={16} className="shrink-0" />
              You can only mark attendance for the {todayCount === 1 ? 'class' : 'classes'} you are scheduled to teach today.
            </div>
          )
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Course</label>
            <select
              required
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="">Select course</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Term</label>
            <select
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {['1', '2', '3'].map((t) => <option key={t} value={t}>Term {t}</option>)}
            </select>
          </div>
        </div>

        {roster.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-3 text-sm font-medium text-slate-500">Student</th>
                  <th className="text-left p-3 text-sm font-medium text-slate-500">Level</th>
                  <th className="text-left p-3 text-sm font-medium text-slate-500">Status</th>
                  <th className="text-left p-3 text-sm font-medium text-slate-500">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {roster.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="p-3 text-sm font-medium text-slate-900">{s.name}</td>
                    <td className="p-3 text-sm text-slate-600">{s.level || '-'}</td>
                    <td className="p-3">
                      <select
                        value={statuses[s.id] || 'PRESENT'}
                        onChange={(e) => setStatuses((prev) => ({ ...prev, [s.id]: e.target.value as RowStatus }))}
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="PRESENT">Present</option>
                        <option value="ABSENT">Absent</option>
                        <option value="LATE">Late</option>
                        <option value="EXCUSED">Excused</option>
                      </select>
                    </td>
                    <td className="p-3">
                      <input
                        type="text"
                        value={remarks[s.id] || ''}
                        onChange={(e) => setRemarks((prev) => ({ ...prev, [s.id]: e.target.value }))}
                        placeholder="Optional remark"
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm w-full focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-500">Select a course to load the roster.</p>
        )}

        <button
          type="button"
          onClick={handleBulk}
          disabled={!courseId || saving || roster.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <CheckSquare size={18} />
          {saving ? 'Saving...' : `Save Attendance (${roster.length})`}
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Past Records</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg overflow-hidden border border-slate-300">
                <button
                  type="button"
                  onClick={() => setViewTab('students')}
                  className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                    viewTab === 'students' ? 'bg-sky-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Student Attendance
                </button>
                <button
                  type="button"
                  onClick={() => setViewTab('mine')}
                  className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                    viewTab === 'mine' ? 'bg-sky-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  My Attendance
                </button>
              </div>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                aria-label="Filter by date"
                className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              {filterDate && (
                <button
                  type="button"
                  onClick={() => setFilterDate('')}
                  className="text-sm text-slate-500 hover:text-slate-700 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          {viewTab === 'students' ? (
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full">
              <thead className="bg-slate-50 sticky top-0">
                <tr>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Student</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Level</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Status</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Date</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Term</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Remarks</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredRecords.map((record) => {
                  return (
                    <tr key={record.id} className="hover:bg-slate-50">
                      <td className="p-4 text-sm font-medium text-slate-900">{studentName(record)}</td>
                      <td className="p-4 text-sm text-slate-600">{studentLevel(record)}</td>
                      <td className="p-4">{statusBadge(record.status)}</td>
                      <td className="p-4 text-sm text-slate-600">{new Date(record.date).toLocaleDateString()}</td>
                      <td className="p-4 text-sm text-slate-600">{record.term || '-'}</td>
                      <td className="p-4 text-sm text-slate-600">{record.remarks || '-'}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => openEdit(record)}
                            className="text-sm text-sky-600 hover:text-sky-800 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(record.id)}
                            className="text-sm text-red-600 hover:text-red-800 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredRecords.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-4 text-center text-sm text-slate-500">
                      {filterDate ? 'No student records for this date' : 'No records yet'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          ) : (
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full">
              <thead className="bg-slate-50 sticky top-0">
                <tr>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Date</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Status</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Term</th>
                  <th className="text-left p-4 text-sm font-medium text-slate-500">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredMine.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50">
                    <td className="p-4 text-sm text-slate-600">{new Date(record.date).toLocaleDateString()}</td>
                    <td className="p-4">{statusBadge(record.status)}</td>
                    <td className="p-4 text-sm text-slate-600">{record.term || '-'}</td>
                    <td className="p-4 text-sm text-slate-600">{record.remarks || '-'}</td>
                  </tr>
                ))}
                {filteredMine.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-4 text-center">
                      {filterDate ? (
                        <span className="inline-flex items-center gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                          <Info size={16} className="shrink-0" />
                          You were not marked as attended on {new Date(`${filterDate}T00:00:00`).toLocaleDateString()}.
                        </span>
                      ) : (
                        <span className="text-sm text-slate-500">No attendance records yet</span>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          )
        }
        </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Edit Attendance</h2>
              <button onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Student</label>
                <p className="text-sm text-slate-900 font-medium px-3 py-2 bg-slate-50 rounded-lg">{studentName(editing)}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as RowStatus })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="LATE">Late</option>
                  <option value="EXCUSED">Excused</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Remarks</label>
                <input
                  type="text"
                  value={editForm.remarks}
                  onChange={(e) => setEditForm({ ...editForm, remarks: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleUpdate}
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors"
                >
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
