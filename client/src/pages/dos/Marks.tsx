import { useState, useEffect, Fragment } from 'react';
import api from '../../api/client';
import { BarChart3, ChevronDown, ChevronRight, GraduationCap, Plus, Pencil, Trash2, Search } from 'lucide-react';
import type { Student, Mark, Enrollment } from '../../types';
import { competencyMeta } from '../../utils/competency';
import { groupStudentsByLevelTrade, departmentOf } from '../../utils/groupStudents';
import PageHeader from '../../components/common/PageHeader';
import { useLanguage } from '../../context/LanguageContext';

interface MarksStudent extends Student {
  enrollments?: Enrollment[];
  marks?: Mark[];
}

interface MarkForm {
  courseId: string;
  score: string;
  totalScore: string;
  term: string;
  remarks: string;
}

const EMPTY_FORM: MarkForm = { courseId: '', score: '', totalScore: '100', term: 'Term 1', remarks: '' };

export default function Marks() {
  const { t } = useLanguage();
  const [students, setStudents] = useState<MarksStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [loadingDetail, setLoadingDetail] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MarkForm>(EMPTY_FORM);
  const [deleting, setDeleting] = useState<Record<string, boolean>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [suggestion, setSuggestion] = useState<{
    assignmentScore?: number | null;
    examScore?: number | null;
    totalScore: number;
    assignmentCount: number;
    examCount: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/students');
        if (!cancelled) setStudents(res.data.students || []);
      } catch {
        if (!cancelled) setError('Failed to load students');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const loadDetail = async (id: string) => {
    const res = await api.get(`/students/${id}`);
    return {
      enrollments: res.data.student?.enrollments || [],
      marks: res.data.student?.marks || [],
    };
  };

  const toggle = async (id: string) => {
    const isOpen = !!expanded[id];
    setExpanded((prev) => ({ ...prev, [id]: !isOpen }));
    if (!isOpen) {
      const existing = students.find((s) => s.id === id);
      if (existing && (!existing.enrollments || !existing.marks)) {
        setLoadingDetail((prev) => ({ ...prev, [id]: true }));
        try {
          const detail = await loadDetail(id);
          setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, ...detail } : s)));
        } catch {
          setError('Failed to load marks');
        } finally {
          setLoadingDetail((prev) => ({ ...prev, [id]: false }));
        }
      }
    }
  };

  const refreshMarks = async (id: string) => {
    const detail = await loadDetail(id);
    setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, ...detail } : s)));
  };

  const handleSave = async (studentId: string) => {
    if (!form.courseId || !form.score) {
      setError('Course and score are required');
      return;
    }
    setSaving((prev) => ({ ...prev, [studentId]: true }));
    setError('');
    try {
      const payload = {
        studentId,
        courseId: form.courseId,
        score: Number(form.score),
        totalScore: form.totalScore ? Number(form.totalScore) : undefined,
        assignmentScore: suggestion?.assignmentScore != null ? suggestion.assignmentScore : undefined,
        examScore: suggestion?.examScore != null ? suggestion.examScore : undefined,
        term: form.term,
        remarks: form.remarks || undefined,
      };
      if (editingId) {
        await api.put(`/marks/${editingId}`, {
          score: payload.score,
          totalScore: payload.totalScore,
          assignmentScore: payload.assignmentScore,
          examScore: payload.examScore,
          term: payload.term,
          remarks: payload.remarks,
        });
      } else {
        await api.post('/marks', payload);
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      setSuggestion(null);
      await refreshMarks(studentId);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Failed to save mark');
    } finally {
      setSaving((prev) => ({ ...prev, [studentId]: false }));
    }
  };

  const handleEdit = (mark: Mark) => {
    setEditingId(mark.id);
    setForm({
      courseId: typeof mark.courseId === 'object' ? mark.courseId.id : String(mark.courseId || ''),
      score: String(mark.score ?? ''),
      totalScore: mark.totalScore != null ? String(mark.totalScore) : '100',
      term: mark.term || 'Term 1',
      remarks: mark.remarks || '',
    });
    setSuggestion(
      mark.assignmentScore != null || mark.examScore != null
        ? {
            assignmentScore: mark.assignmentScore ?? null,
            examScore: mark.examScore ?? null,
            totalScore: mark.score ?? 0,
            assignmentCount: mark.assignmentScore != null ? 1 : 0,
            examCount: mark.examScore != null ? 1 : 0,
          }
        : null
    );
  };

  const handleDelete = async (studentId: string, markId: string) => {
    setDeleting((prev) => ({ ...prev, [markId]: true }));
    setError('');
    try {
      await api.delete(`/marks/${markId}`);
      await refreshMarks(studentId);
      if (editingId === markId) {
        setEditingId(null);
        setForm(EMPTY_FORM);
        setSuggestion(null);
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Failed to delete mark');
    } finally {
      setDeleting((prev) => ({ ...prev, [markId]: false }));
    }
  };

  const handleCourseChange = async (studentId: string, courseId: string) => {
    setForm((prev) => ({ ...prev, courseId }));
    setSuggestion(null);
    if (!courseId) return;
    try {
      const res = await api.get(`/marks/suggest/${studentId}/${courseId}`);
      const s = res.data.suggestion;
      setSuggestion(s);
      setForm((prev) => ({
        ...prev,
        courseId,
        score: s.totalScore != null ? String(s.totalScore) : prev.score,
        totalScore: String(s.total || 100),
      }));
    } catch {
      setSuggestion(null);
    }
  };

  if (loading) return <div className="p-6 text-slate-500">{t('common.loading')}</div>;

  const nameOf = (s: Student) => {
    if (s.userId && typeof s.userId === 'object') return `${s.userId.firstName} ${s.userId.lastName}`.trim() || s.id;
    return s.id;
  };

  const classKeyOf = (s: Student) => {
    const level = s.level || 'Unassigned';
    const dept = departmentOf(s);
    const trade = dept?.code || dept?.name || 'Unassigned';
    return `${level}::${trade}`;
  };

  const matchesSearch = (s: Student) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return nameOf(s).toLowerCase().includes(q);
  };

  const groups = groupStudentsByLevelTrade(students);
  const visibleStudents = students.filter((s) => {
    const inClass = !selectedClass || classKeyOf(s) === selectedClass;
    return inClass && matchesSearch(s);
  });

  const courseName = (mark: Mark) => {
    if (mark.courseId && typeof mark.courseId === 'object') return mark.courseId.name;
    return '-';
  };

  const gradeBadge = (grade?: string) => {
    if (!grade) return <span className="text-slate-400">-</span>;
    const meta = competencyMeta(grade as 'NOT_YET_COMPETENT' | 'GOOD' | 'COMPETENT' | 'PENDING');
    return (
      <span className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full ${meta.classes}`}>
        {meta.label}
      </span>
    );
  };

  const renderMarkForm = (s: MarksStudent) => {
    const enrollments = s.enrollments || [];
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 mb-4">
        <h4 className="text-sm font-semibold text-slate-700 mb-3">
          {editingId ? 'Edit Mark' : 'Add Mark'}
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="col-span-2 lg:col-span-1">
            <label className="block text-xs font-medium text-slate-500 mb-1">Course</label>
            <select
              value={form.courseId}
              onChange={(e) => handleCourseChange(s.id, e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="">Select course</option>
              {enrollments.map((en) => (
                <option key={en.id} value={typeof en.courseId === 'object' ? en.courseId.id : String(en.courseId)}>
                  {typeof en.courseId === 'object' ? en.courseId.name : `Course #${en.courseId}`}
                </option>
              ))}
              {enrollments.length === 0 && <option disabled>No courses enrolled</option>}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Score</label>
            <input
              type="number"
              value={form.score}
              onChange={(e) => setForm((prev) => ({ ...prev, score: e.target.value }))}
              placeholder="e.g. 75"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Total</label>
            <input
              type="number"
              value={form.totalScore}
              onChange={(e) => setForm((prev) => ({ ...prev, totalScore: e.target.value }))}
              placeholder="100"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Term</label>
            <select
              value={form.term}
              onChange={(e) => setForm((prev) => ({ ...prev, term: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="Term 1">Term 1</option>
              <option value="Term 2">Term 2</option>
              <option value="Term 3">Term 3</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Remarks</label>
            <input
              type="text"
              value={form.remarks}
              onChange={(e) => setForm((prev) => ({ ...prev, remarks: e.target.value }))}
              placeholder="Optional"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>
        {suggestion && (
          <div className="mt-3 bg-sky-50 border border-sky-200 rounded-lg p-3 text-sm text-sky-800">
            <p className="font-medium mb-1">Auto-calculated from graded work</p>
            <p>
              {suggestion.assignmentScore != null ? (
                <>Assignment {suggestion.assignmentScore}/50 ({suggestion.assignmentCount} graded)</>
              ) : (
                <>No graded assignments</>
              )}
              {' · '}
              {suggestion.examScore != null ? (
                <>Exam {suggestion.examScore}/50 ({suggestion.examCount} graded)</>
              ) : (
                <>No graded exams</>
              )}
              {' · '}
              <span className="font-semibold">Total {suggestion.totalScore}/100</span>
            </p>
          </div>
        )}
        <div className="mt-3 flex items-center gap-3 justify-end">
          {editingId && (
            <button
              onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}
              className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 transition-colors"
            >
              Cancel
            </button>
          )}
          <button
            onClick={() => handleSave(s.id)}
            disabled={saving[s.id]}
            className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50 transition-colors flex items-center gap-2"
          >
            <Plus size={16} />
            {saving[s.id] ? 'Saving...' : editingId ? 'Update' : 'Add Mark'}
          </button>
        </div>
      </div>
    );
  };

  const renderMarks = (s: MarksStudent) => {
    const marks = s.marks || [];
    if (loadingDetail[s.id]) return <p className="p-4 text-sm text-slate-500">Loading marks...</p>;
    return (
      <div>
        {renderMarkForm(s)}
        {marks.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">No marks recorded yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-3 text-sm font-medium text-slate-500">Course</th>
                  <th className="text-left p-3 text-sm font-medium text-slate-500">Score</th>
                  <th className="text-left p-3 text-sm font-medium text-slate-500">Total</th>
                  <th className="text-left p-3 text-sm font-medium text-slate-500">Grade</th>
                  <th className="text-left p-3 text-sm font-medium text-slate-500">Term</th>
                  <th className="text-left p-3 text-sm font-medium text-slate-500">Remarks</th>
                  <th className="text-left p-3 text-sm font-medium text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {marks.map((m: Mark) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="p-3 text-sm font-medium text-slate-900">{courseName(m)}</td>
                    <td className="p-3 text-sm text-slate-600">
                      {m.score}
                      {m.assignmentScore != null || m.examScore != null ? (
                        <span className="block text-xs text-slate-400">
                          A {m.assignmentScore ?? '-'}/50 · E {m.examScore ?? '-'}/50
                        </span>
                      ) : null}
                    </td>
                    <td className="p-3 text-sm text-slate-600">{m.totalScore ?? 100}</td>
                    <td className="p-3">{gradeBadge(m.grade)}</td>
                    <td className="p-3 text-sm text-slate-600">{m.term || '-'}</td>
                    <td className="p-3 text-sm text-slate-600">{m.remarks || '-'}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleEdit(m)}
                          className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors"
                        >
                          <Pencil size={14} /> Edit
                        </button>
                        <button
                          onClick={() => handleDelete(s.id, m.id)}
                          disabled={deleting[m.id]}
                          className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors disabled:opacity-50"
                        >
                          <Trash2 size={14} /> {deleting[m.id] ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader icon={BarChart3} title={t('nav.marks')} subtitle={t('dashboard.overview')} />

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm p-3 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={t('students.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
          />
        </div>
        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 outline-none"
        >
          <option value="">{t('students.allClasses')} ({students.length})</option>
          {groups.map((g) => (
            <option key={`${g.level}::${g.trade}`} value={`${g.level}::${g.trade}`}>
              {g.level} {g.trade} Students ({g.students.length})
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500"></th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Student</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Level</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Trade</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Marks Recorded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleStudents.map((s) => {
                const isOpen = !!expanded[s.id];
                return (
                  <Fragment key={s.id}>
                    <tr
                      className="hover:bg-slate-50 cursor-pointer"
                      onClick={() => toggle(s.id)}
                    >
                      <td className="p-4 text-slate-400 hover:text-slate-600">
                        {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                      </td>
                      <td className="p-4 text-sm font-medium text-slate-900">
                        <span className="flex items-center gap-2">
                          <GraduationCap size={16} className="text-sky-600" />
                          {nameOf(s)}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-slate-600">{s.level || '-'}</td>
                      <td className="p-4 text-sm text-slate-600">
                        {s.departmentId && typeof s.departmentId === 'object' ? s.departmentId.name : s.department?.name || '-'}
                      </td>
                      <td className="p-4 text-sm text-slate-600">{(s.marks || []).length}</td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-slate-50/60">
                        <td colSpan={5} className="p-4">{renderMarks(s)}</td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
              {visibleStudents.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-sm text-slate-500">No students found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
