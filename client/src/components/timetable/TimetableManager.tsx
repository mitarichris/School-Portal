import { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../../api/client';
import { CalendarDays, Plus, Edit2, Trash2, X } from 'lucide-react';
import type { TimetableEntry, Course, Teacher, Department } from '../../types';

const LEVELS = ['Level 3', 'Level 4', 'Level 5'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const DEFAULT_PERIODS = [
  { startTime: '08:00', endTime: '10:00' },
  { startTime: '10:30', endTime: '12:30' },
  { startTime: '14:00', endTime: '16:00' },
  { startTime: '16:15', endTime: '18:15' },
];

interface FormState {
  day: string;
  startTime: string;
  endTime: string;
  courseId: string;
  teacherId: string;
}

const emptyForm: FormState = { day: DAYS[0], startTime: '08:00', endTime: '10:00', courseId: '', teacherId: '' };

const deptIdOf = (d: TimetableEntry['departmentId'] | undefined): string =>
  d && typeof d === 'object' ? d.id : (d as string | undefined) || '';

const deptCodeOf = (d: Department | undefined | string): string =>
  d && typeof d === 'object' ? d.code : '-';

const courseCodeOf = (c: Course | undefined | string): string =>
  c && typeof c === 'object' ? c.code : '-';

const teacherNameOf = (t: Teacher | undefined | string): string => {
  if (t && typeof t === 'object' && t.userId && typeof t.userId === 'object') {
    return `${t.userId.firstName} ${t.userId.lastName}`.trim() || t.id;
  }
  return '-';
};

interface TimetableManagerProps {
  canEdit?: boolean;
}

export default function TimetableManager({ canEdit = true }: TimetableManagerProps) {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [trades, setTrades] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedLevel, setSelectedLevel] = useState('Level 3');
  const [selectedTradeId, setSelectedTradeId] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<TimetableEntry | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchAll = useCallback(async () => {
    const [tRes, cRes, teRes, depRes] = await Promise.all([
      api.get('/timetables'),
      api.get('/courses'),
      api.get('/teachers'),
      api.get('/departments'),
    ]);
    const depts: Department[] = depRes.data.departments || [];
    return {
      entries: tRes.data.timetables as TimetableEntry[],
      courses: cRes.data.courses as Course[],
      teachers: teRes.data.teachers as Teacher[],
      depts,
    };
  }, []);

  const applyData = (data: { entries: TimetableEntry[]; courses: Course[]; teachers: Teacher[]; depts: Department[] }) => {
    setEntries(data.entries);
    setCourses(data.courses);
    setTeachers(data.teachers);
    setTrades(data.depts);
  };

  const levelTrades = useMemo(
    () => trades.filter((t) => t.name?.toLowerCase().includes(selectedLevel.toLowerCase())),
    [trades, selectedLevel]
  );

  const activeTradeId = levelTrades.some((t) => t.id === selectedTradeId)
    ? selectedTradeId
    : levelTrades[0]?.id || '';

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchAll();
        if (cancelled) return;
        applyData(data);
      } catch {
        if (!cancelled) setError('Failed to load timetable');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [fetchAll]);

  const classEntries = useMemo(
    () => entries.filter((e) => e.level === selectedLevel && deptIdOf(e.departmentId) === activeTradeId),
    [entries, selectedLevel, activeTradeId]
  );

  const periods = useMemo(() => {
    const set = new Map<string, { startTime: string; endTime: string }>();
    for (const e of classEntries) {
      set.set(e.startTime, { startTime: e.startTime, endTime: e.endTime });
    }
    for (const p of DEFAULT_PERIODS) {
      if (!set.has(p.startTime)) set.set(p.startTime, p);
    }
    return Array.from(set.values()).sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [classEntries]);

  const classCourses = useMemo(() => {
    const tradeId = activeTradeId;
    if (!tradeId) return [];
    return courses.filter(
      (c) =>
        c.level === selectedLevel &&
        Array.isArray(c.departmentIds) &&
        (c.departmentIds as Array<string | Department>).some((d) => (typeof d === 'object' ? d.id : d) === tradeId)
    );
  }, [courses, selectedLevel, activeTradeId]);

  const teacherIdOfCourse = (courseId: string): string => {
    const course = courses.find((c) => c.id === courseId);
    if (course && course.teacherId) {
      return typeof course.teacherId === 'object' ? course.teacherId.id : course.teacherId;
    }
    return '';
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (entry: TimetableEntry) => {
    setEditing(entry);
    setForm({
      day: entry.day,
      startTime: entry.startTime,
      endTime: entry.endTime,
      courseId: typeof entry.courseId === 'object' ? entry.courseId.id : (entry.courseId?.toString() || ''),
      teacherId: typeof entry.teacherId === 'object' ? entry.teacherId.id : (entry.teacherId?.toString() || ''),
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        departmentId: activeTradeId,
        level: selectedLevel,
        day: form.day,
        startTime: form.startTime,
        endTime: form.endTime,
        courseId: form.courseId,
        teacherId: form.teacherId || teacherIdOfCourse(form.courseId),
      };
      if (editing) {
        await api.put(`/timetables/${editing.id}`, payload);
      } else {
        await api.post('/timetables', payload);
      }
      setShowForm(false);
      setEditing(null);
      setForm(emptyForm);
      applyData(await fetchAll());
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error?.response?.data?.message || (editing ? 'Failed to update session' : 'Failed to add session'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this timetable session?')) return;
    try {
      await api.delete(`/timetables/${id}`);
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch {
      setError('Failed to delete session');
    }
  };

  const entryFor = (day: string, startTime: string) =>
    classEntries.find((e) => e.day === day && e.startTime === startTime);

  if (loading) return <div className="p-6 text-slate-500">Loading timetable...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CalendarDays className="text-sky-600" size={28} />
          <h1 className="text-2xl font-bold text-slate-900">Timetable</h1>
        </div>
        {canEdit && (
          <button onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">
            <Plus size={18} /> Add Session
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium text-slate-600" htmlFor="tt-level">Level:</label>
        <select id="tt-level" value={selectedLevel} onChange={(e) => setSelectedLevel(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
          {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <label className="text-sm font-medium text-slate-600" htmlFor="tt-trade">Trade:</label>
        <select id="tt-trade" value={activeTradeId} onChange={(e) => setSelectedTradeId(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
          {levelTrades.map((t) => <option key={t.id} value={t.id}>{t.code} - {t.name}</option>)}
        </select>
        <span className="text-sm text-slate-500">
          {selectedLevel} · {deptCodeOf(levelTrades.find((t) => t.id === activeTradeId))} timetable
        </span>
      </div>

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Time</th>
                {DAYS.map((d) => <th key={d} className="text-left p-4 text-sm font-medium text-slate-500">{d}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {periods.map((p) => (
                <tr key={p.startTime} className="align-top">
                  <td className="p-4 text-sm font-medium text-slate-700 whitespace-nowrap">
                    {p.startTime} - {p.endTime}
                  </td>
                  {DAYS.map((day) => {
                    const entry = entryFor(day, p.startTime);
                    if (!entry) {
                      return (
                        <td key={day} className="p-4">
                          {canEdit ? (
                            <button onClick={openCreate}
                              className="w-full text-left text-sm text-slate-300 hover:text-sky-500 transition-colors">
                              + Add
                            </button>
                          ) : (
                            <span className="w-full text-left text-sm text-slate-200">—</span>
                          )}
                        </td>
                      );
                    }
                    return (
                      <td key={day} className="p-4">
                        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                          <p className="text-sm font-semibold text-slate-900">{courseCodeOf(entry.courseId)}</p>
                          <p className="text-xs text-slate-500">{teacherNameOf(entry.teacherId)}</p>
                          {canEdit && (
                            <div className="flex items-center gap-2 mt-1">
                              <button onClick={() => openEdit(entry)}
                                className="flex items-center gap-1 text-xs text-sky-600 hover:text-sky-800 transition-colors">
                                <Edit2 size={13} /> Edit
                              </button>
                              <button onClick={() => handleDelete(entry.id)}
                                className="flex items-center gap-1 text-xs text-red-600 hover:text-red-800 transition-colors">
                                <Trash2 size={13} /> Delete
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
              {classEntries.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-sm text-slate-500">
                    {canEdit ? 'No sessions yet. Add your first session.' : 'No sessions for this class.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit Session' : 'Add Session'}</h2>
              <button onClick={() => { setShowForm(false); setEditing(null); }} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Day *</label>
                  <select required value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                    {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Time Slot *</label>
                  <select required value={form.startTime}
                    onChange={(e) => {
                      const p = periods.find((x) => x.startTime === e.target.value) || DEFAULT_PERIODS.find((x) => x.startTime === e.target.value);
                      setForm({ ...form, startTime: e.target.value, endTime: p ? p.endTime : '' });
                    }}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                    {periods.map((p) => <option key={p.startTime} value={p.startTime}>{p.startTime} - {p.endTime}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Course *</label>
                <select required value={form.courseId}
                  onChange={(e) => setForm({ ...form, courseId: e.target.value, teacherId: teacherIdOfCourse(e.target.value) })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                  <option value="">Select course</option>
                  {classCourses.map((c) => (
                    <option key={c.id} value={c.id}>{c.code} - {c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Teacher *</label>
                <select required value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                  <option value="">Select teacher</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>{teacherNameOf(t)}{t.phone ? ` (${t.phone})` : ''}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setShowForm(false); setEditing(null); }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit" disabled={saving}
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors disabled:opacity-50">
                  {saving ? 'Saving...' : editing ? 'Update' : 'Add'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
