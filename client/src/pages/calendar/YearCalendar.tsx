import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CalendarDays, ChevronLeft, ChevronRight, Plus, Edit2, Trash2, X,
  Sun, Sparkles, GraduationCap, Flag,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import PageHeader from '../../components/common/PageHeader';

type EntryKind = 'holiday' | 'dayoff' | 'event';

interface DayEntry {
  label: string;
  kind: EntryKind;
  category?: string;
  description?: string;
  id?: string;
}

interface Holiday { date: string; reason: string }
interface DayOffItem { id: string; date: string; reason?: string }
interface CalendarEventItem {
  id: string;
  title: string;
  description?: string;
  date: string;
  endDate?: string | null;
  category: string;
}
interface CalendarData {
  year: number;
  holidays: Holiday[];
  dayOffs: DayOffItem[];
  events: CalendarEventItem[];
}

const CATEGORIES = ['EVENT', 'EXAM', 'TERM', 'CEREMONY'] as const;
const CATEGORY_LABELS: Record<string, string> = {
  EVENT: 'School Event',
  EXAM: 'Exam',
  TERM: 'Term',
  CEREMONY: 'Ceremony',
};
const ENTRY_STYLES: Record<string, { cell: string; dot: string; badge: string; icon: typeof CalendarDays }> = {
  holiday: { cell: 'bg-rose-500', dot: 'bg-rose-500', badge: 'bg-rose-50 text-rose-700 border-rose-200', icon: Flag },
  dayoff: { cell: 'bg-amber-500', dot: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700 border-amber-200', icon: Sun },
  EVENT: { cell: 'bg-sky-500', dot: 'bg-sky-500', badge: 'bg-sky-50 text-sky-700 border-sky-200', icon: CalendarDays },
  EXAM: { cell: 'bg-violet-500', dot: 'bg-violet-500', badge: 'bg-violet-50 text-violet-700 border-violet-200', icon: GraduationCap },
  TERM: { cell: 'bg-emerald-500', dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CalendarDays },
  CEREMONY: { cell: 'bg-indigo-500', dot: 'bg-indigo-500', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: Sparkles },
};
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const todayKey = dateKey(new Date());

const emptyForm = {
  title: '',
  category: 'EVENT' as (typeof CATEGORIES)[number],
  date: todayKey,
  endDate: '',
  description: '',
};

export default function YearCalendar() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const isAdmin = user?.role === 'ADMIN';

  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState<CalendarData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/calendar', { params: { year } });
      setData(res.data);
    } catch {
      setError('Failed to load the calendar');
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => { load(); }, [load]);

  const entriesByDate = useMemo(() => {
    const map = new Map<string, DayEntry[]>();
    const add = (key: string, entry: DayEntry) => {
      const list = map.get(key) || [];
      list.push(entry);
      map.set(key, list);
    };

    for (const h of data?.holidays || []) {
      if (h.date) add(h.date.slice(0, 10), { label: h.reason || 'Public Holiday', kind: 'holiday' });
    }

    const holidayDates = new Set((data?.holidays || []).map((h) => h.date.slice(0, 10)));
    for (const d of data?.dayOffs || []) {
      const key = String(d.date).slice(0, 10);
      // Built-in public holidays are also stored in Days Off; show them once.
      if (holidayDates.has(key)) continue;
      add(key, { label: d.reason || 'Day Off', kind: 'dayoff' });
    }

    for (const ev of data?.events || []) {
      const start = new Date(ev.date);
      if (Number.isNaN(start.getTime())) continue;
      const end = ev.endDate ? new Date(ev.endDate) : start;
      const last = Number.isNaN(end.getTime()) ? start : end;
      const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const stop = new Date(last.getFullYear(), last.getMonth(), last.getDate());
      let guard = 0;
      while (cursor <= stop && guard < 366) {
        add(dateKey(cursor), {
          label: ev.title,
          kind: 'event',
          category: ev.category,
          description: ev.description,
          id: ev.id,
        });
        cursor.setDate(cursor.getDate() + 1);
        guard++;
      }
    }
    return map;
  }, [data]);

  const selectedEntries = entriesByDate.get(selectedDate) || [];
  const yearEvents = data?.events || [];

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setFormError('');
    setShowForm(false);
  };

  const startEdit = (ev: CalendarEventItem) => {
    setForm({
      title: ev.title,
      category: (CATEGORIES.includes(ev.category as (typeof CATEGORIES)[number]) ? ev.category : 'EVENT') as (typeof CATEGORIES)[number],
      date: String(ev.date).slice(0, 10),
      endDate: ev.endDate ? String(ev.endDate).slice(0, 10) : '',
      description: ev.description || '',
    });
    setEditingId(ev.id);
    setFormError('');
    setShowForm(true);
  };

  const submitEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category,
        date: form.date,
        endDate: form.endDate || undefined,
        description: form.description.trim() || undefined,
      };
      if (editingId) await api.put(`/calendar/events/${editingId}`, payload);
      else await api.post('/calendar/events', payload);
      resetForm();
      await load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setFormError(e?.response?.data?.message || 'Failed to save event');
    } finally {
      setSaving(false);
    }
  };

  const deleteEvent = async (ev: CalendarEventItem) => {
    if (!window.confirm(`Delete "${ev.title}"?`)) return;
    try {
      await api.delete(`/calendar/events/${ev.id}`);
      await load();
    } catch {
      setError('Failed to delete event');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        icon={CalendarDays}
        title={t('nav.calendar')}
        subtitle="Whole-year view of public holidays, days off and school events"
        actions={(
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-white border border-slate-300 rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => setYear((y) => y - 1)}
                className="p-2 text-slate-600 hover:bg-slate-100"
                aria-label="Previous year"
              ><ChevronLeft size={16} /></button>
              <span className="px-3 text-sm font-semibold text-slate-900 min-w-[4rem] text-center">{year}</span>
              <button
                type="button"
                onClick={() => setYear((y) => y + 1)}
                className="p-2 text-slate-600 hover:bg-slate-100"
                aria-label="Next year"
              ><ChevronRight size={16} /></button>
            </div>
            {year !== new Date().getFullYear() && (
              <button
                type="button"
                onClick={() => setYear(new Date().getFullYear())}
                className="px-3 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
              >Today</button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => (showForm ? resetForm() : setShowForm(true))}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700"
              >
                {showForm ? <X size={16} /> : <Plus size={16} />}
                {showForm ? 'Close' : 'Add Event'}
              </button>
            )}
          </div>
        )}
      />

      {/* Legend */}
      <div className="bg-white rounded-xl shadow-sm px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
        <span className="font-medium text-slate-700">Legend:</span>
        {Object.entries(ENTRY_STYLES).map(([key, style]) => (
          <span key={key} className="inline-flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${style.dot}`} />
            {key === 'holiday' ? 'Public Holiday' : key === 'dayoff' ? 'Day Off' : CATEGORY_LABELS[key]}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 ml-auto">
          <span className="w-3 h-3 rounded border-2 border-sky-600" /> Selected day
        </span>
      </div>

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      {isAdmin && showForm && (
        <form onSubmit={submitEvent} className="bg-white rounded-xl shadow-sm p-4 sm:p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Edit Event' : 'New School Event'}
          </h2>
          {formError && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{formError}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
              <input
                type="text" required value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                placeholder="e.g. Term 1 Exams"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as (typeof CATEGORIES)[number] })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Start date</label>
              <input
                type="date" required value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">End date (optional)</label>
              <input
                type="date" value={form.endDate} min={form.date}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Description (optional)</label>
              <input
                type="text" value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                placeholder="Additional details"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit" disabled={saving}
              className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50"
            >{saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Event'}</button>
            <button
              type="button" onClick={resetForm}
              className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-200"
            >Cancel</button>
          </div>
        </form>
      )}

      {/* Selected day details */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="flex items-center justify-between gap-3 mb-2">
          <h2 className="text-sm font-semibold text-slate-900">
            {new Date(`${selectedDate}T12:00:00`).toLocaleDateString(undefined, {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
            })}
          </h2>
          {selectedDate === todayKey && (
            <span className="text-xs font-medium text-sky-700 bg-sky-50 px-2 py-0.5 rounded">Today</span>
          )}
        </div>
        {selectedEntries.length ? (
          <div className="flex flex-wrap gap-2">
            {selectedEntries.map((entry, i) => {
              const style = ENTRY_STYLES[entry.category || entry.kind] || ENTRY_STYLES.event;
              const Icon = style.icon;
              return (
                <div key={`${entry.label}-${i}`} className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm ${style.badge}`}>
                  <Icon size={14} />
                  <span className="font-medium">{entry.label}</span>
                  {entry.description && <span className="text-xs opacity-80">- {entry.description}</span>}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No holidays, days off or events on this date.</p>
        )}
      </div>

      {loading ? (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-sm text-slate-500">Loading calendar...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {MONTHS.map((monthName, month) => {
            const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const cells: Array<number | null> = [
              ...Array.from({ length: firstWeekday }, () => null),
              ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
            ];
            while (cells.length % 7 !== 0) cells.push(null);

            return (
              <div key={month} className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">{monthName} {year}</h3>
                  <span className="text-xs text-slate-500">
                    {(data?.holidays || []).filter((h) => h.date.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`)).length} holidays
                  </span>
                </div>
                <div className="grid grid-cols-7 text-center text-[11px] font-medium text-slate-500 border-b border-slate-100">
                  {WEEKDAYS.map((w) => <div key={w} className="py-1.5">{w}</div>)}
                </div>
                <div className="grid grid-cols-7">
                  {cells.map((day, idx) => {
                    if (day === null) return <div key={`empty-${idx}`} className="h-14 bg-slate-50/40 border-b border-r border-slate-100" />;
                    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const entries = entriesByDate.get(key) || [];
                    const weekday = (firstWeekday + day - 1) % 7;
                    const isWeekend = weekday >= 5;
                    const isToday = key === todayKey;
                    const isSelected = key === selectedDate;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedDate(key)}
                        title={entries.length ? entries.map((e) => e.label).join(', ') : undefined}
                        className={`h-14 p-1 text-left border-b border-r border-slate-100 flex flex-col gap-0.5 transition-colors ${
                          isSelected ? 'bg-sky-50 ring-2 ring-inset ring-sky-500'
                            : isToday ? 'bg-sky-50/60'
                            : isWeekend ? 'bg-slate-50/70 hover:bg-slate-100' : 'hover:bg-slate-50'
                        }`}
                      >
                        <span className={`text-xs leading-none font-medium ${
                          isToday ? 'text-sky-700 font-bold' : isWeekend ? 'text-slate-400' : 'text-slate-700'
                        }`}>{day}</span>
                        {entries.length > 0 && (
                          <>
                            <div className="flex gap-0.5">
                              {entries.slice(0, 4).map((entry, i) => (
                                <span
                                  key={i}
                                  className={`w-1.5 h-1.5 rounded-full ${(ENTRY_STYLES[entry.category || entry.kind] || ENTRY_STYLES.event).cell}`}
                                />
                              ))}
                            </div>
                            <span className="text-[10px] leading-tight text-slate-600 truncate w-full">
                              {entries[0].label}
                            </span>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isAdmin && yearEvents.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">School Events ({year})</h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {yearEvents.map((ev) => {
              const style = ENTRY_STYLES[ev.category] || ENTRY_STYLES.event;
              return (
                <li key={ev.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs px-2 py-0.5 rounded border font-medium ${style.badge}`}>
                        {CATEGORY_LABELS[ev.category] || ev.category}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">{ev.title}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(ev.date).toLocaleDateString()}
                      {ev.endDate && ` - ${new Date(ev.endDate).toLocaleDateString()}`}
                      {ev.description ? ` · ${ev.description}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button" onClick={() => startEdit(ev)}
                      className="p-2 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-lg"
                      aria-label="Edit event"
                    ><Edit2 size={15} /></button>
                    <button
                      type="button" onClick={() => deleteEvent(ev)}
                      className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      aria-label="Delete event"
                    ><Trash2 size={15} /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
