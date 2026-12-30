import { useState, useEffect, useCallback, Fragment } from 'react';
import api from '../../api/client';
import { GraduationCap, RefreshCw, ArrowUpCircle, Eye, X, BarChart3, AlertTriangle, FileText, CalendarCheck, Plus, Pencil, Trash2 } from 'lucide-react';
import type { Student, StudentResultsPayload, Mark, Discipline, StudentResult, Enrollment } from '../../types';
import { isPassed, competencyMeta } from '../../utils/competency';
import { groupStudentsByLevelTrade } from '../../utils/groupStudents';
import PageHeader from '../../components/common/PageHeader';
import { useLanguage } from '../../context/LanguageContext';

interface AttendanceRecord {
  id: string;
  status: string;
  date: string;
  term?: string;
  remarks?: string;
  courseId: { id: string; name: string; code?: string } | string;
}

interface StudentDetail {
  results: StudentResult[];
  marks: Mark[];
  discipline: Discipline[];
  disciplineRemaining?: number;
  attendance: AttendanceRecord[];
  enrollments: Enrollment[];
}

const ATTENDANCE_STYLES: Record<string, string> = {
  PRESENT: 'text-green-700 bg-green-50 border-green-200',
  ABSENT: 'text-red-700 bg-red-50 border-red-200',
  LATE: 'text-amber-700 bg-amber-50 border-amber-200',
  EXCUSED: 'text-slate-700 bg-slate-50 border-slate-200',
};

interface MarkForm {
  courseId: string;
  score: string;
  totalScore: string;
  term: string;
  remarks: string;
}

const EMPTY_MARK_FORM: MarkForm = { courseId: '', score: '', totalScore: '100', term: 'Term 1', remarks: '' };

export default function Students({ embedded = false }: { embedded?: boolean }) {
  const { t } = useLanguage();
  const [students, setStudents] = useState<Student[]>([]);
  const [resultsMap, setResultsMap] = useState<Record<string, StudentResultsPayload>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [viewing, setViewing] = useState<Student | null>(null);
  const [detail, setDetail] = useState<StudentDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [activeTab, setActiveTab] = useState<'grades' | 'marks' | 'attendance' | 'discipline'>('grades');

  const [markForm, setMarkForm] = useState<MarkForm>(EMPTY_MARK_FORM);
  const [editingMarkId, setEditingMarkId] = useState<string | null>(null);
  const [savingMark, setSavingMark] = useState(false);
  const [deletingMarkId, setDeletingMarkId] = useState<string | null>(null);
  const [markSuggestion, setMarkSuggestion] = useState<{
    assignmentScore?: number | null;
    examScore?: number | null;
    totalScore: number;
    assignmentCount: number;
    examCount: number;
  } | null>(null);

  const fetchData = useCallback(async () => {
    const [sRes, rRes] = await Promise.all([
      api.get('/students'),
      api.get('/students/results'),
    ]);
    setStudents(sRes.data.students || []);
    const map: Record<string, StudentResultsPayload> = {};
    (rRes.data.students || []).forEach((s: StudentResultsPayload) => { map[s.student.id] = s; });
    setResultsMap(map);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await fetchData();
      } catch {
        if (!cancelled) setError('Failed to load students');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [fetchData]);

  const handleRetry = async () => {
    setLoading(true);
    setError('');
    try {
      await fetchData();
    } catch {
      setError('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const togglePromotion = async (student: Student) => {
    setSavingId(student.id);
    try {
      await api.put(`/students/${student.id}`, { passedLevel: !student.passedLevel });
      setStudents((prev) => prev.map((s) => (s.id === student.id ? { ...s, passedLevel: !s.passedLevel } : s)));
    } catch {
      setError('Failed to update promotion status');
    } finally {
      setSavingId('');
    }
  };

  const nameOf = (s: Student) => {
    if (s.userId && typeof s.userId === 'object') return `${s.userId.firstName} ${s.userId.lastName}`.trim() || s.id;
    return s.id;
  };

  const tradeOf = (s: Student) => {
    if (s.departmentId && typeof s.departmentId === 'object') return s.departmentId.name;
    return s.department?.name || '-';
  };

  const courseNameOf = (c: Mark['courseId']) =>
    c && typeof c === 'object' ? c.name : '-';

  const courseNameFromAttendance = (c: AttendanceRecord['courseId']) =>
    c && typeof c === 'object' ? [c.code, c.name].filter(Boolean).join(' - ') : '-';

  const openView = async (student: Student) => {
    setViewing(student);
    setActiveTab('grades');
    setDetailError('');
    setDetailLoading(true);
    setDetail(null);
    setMarkForm(EMPTY_MARK_FORM);
    setEditingMarkId(null);
    setMarkSuggestion(null);
    try {
      const studentId = student.id || (student as any)._id as string;
      const res = await api.get(`/students/${studentId}`);
      const st = res.data.student || {};
      setDetail({
        results: st.results || [],
        marks: st.marks || [],
        discipline: st.discipline || [],
        disciplineRemaining: st.disciplineRemaining,
        attendance: st.attendance || [],
        enrollments: st.enrollments || [],
      });
    } catch {
      setDetailError('Failed to load student details');
    } finally {
      setDetailLoading(false);
    }
  };

  const closeView = () => {
    setViewing(null);
    setDetail(null);
    setDetailError('');
    setMarkForm(EMPTY_MARK_FORM);
    setEditingMarkId(null);
    setMarkSuggestion(null);
  };

  const refreshDetail = async () => {
    if (!viewing) return;
    try {
      const res = await api.get(`/students/${viewing.id}`);
      const st = res.data.student || {};
      setDetail({
        results: st.results || [],
        marks: st.marks || [],
        discipline: st.discipline || [],
        disciplineRemaining: st.disciplineRemaining,
        attendance: st.attendance || [],
        enrollments: st.enrollments || [],
      });
    } catch {
      setDetail(null);
    }
  };

  const handleMarkCourseChange = async (courseId: string) => {
    setMarkForm((prev) => ({ ...prev, courseId }));
    setMarkSuggestion(null);
    if (!courseId || !viewing) return;
    try {
      const res = await api.get(`/marks/suggest/${viewing.id}/${courseId}`);
      const s = res.data.suggestion;
      setMarkSuggestion(s);
      setMarkForm((prev) => ({
        ...prev,
        courseId,
        score: s.totalScore != null ? String(s.totalScore) : prev.score,
        totalScore: String(s.total || 100),
      }));
    } catch {
      setMarkSuggestion(null);
    }
  };

  const handleSaveMark = async () => {
    if (!markForm.courseId || !markForm.score || !viewing) return;
    setSavingMark(true);
    try {
      const payload = {
        studentId: viewing.id,
        courseId: markForm.courseId,
        score: Number(markForm.score),
        totalScore: markForm.totalScore ? Number(markForm.totalScore) : undefined,
        assignmentScore: markSuggestion?.assignmentScore != null ? markSuggestion.assignmentScore : undefined,
        examScore: markSuggestion?.examScore != null ? markSuggestion.examScore : undefined,
        term: markForm.term,
        remarks: markForm.remarks || undefined,
      };
      if (editingMarkId) {
        await api.put(`/marks/${editingMarkId}`, {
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
      setMarkForm(EMPTY_MARK_FORM);
      setEditingMarkId(null);
      setMarkSuggestion(null);
      await refreshDetail();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Failed to save mark');
    } finally {
      setSavingMark(false);
    }
  };

  const handleEditMark = (mark: Mark) => {
    setEditingMarkId(mark.id);
    setMarkForm({
      courseId: typeof mark.courseId === 'object' ? mark.courseId.id : String(mark.courseId || ''),
      score: String(mark.score ?? ''),
      totalScore: mark.totalScore != null ? String(mark.totalScore) : '100',
      term: mark.term || 'Term 1',
      remarks: mark.remarks || '',
    });
    setMarkSuggestion(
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

  const handleDeleteMark = async (markId: string) => {
    setDeletingMarkId(markId);
    try {
      await api.delete(`/marks/${markId}`);
      if (editingMarkId === markId) {
        setEditingMarkId(null);
        setMarkForm(EMPTY_MARK_FORM);
        setMarkSuggestion(null);
      }
      await refreshDetail();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Failed to delete mark');
    } finally {
      setDeletingMarkId(null);
    }
  };

  const groups = groupStudentsByLevelTrade(students);
  const selectedKey = selectedClass || (groups[0] ? `${groups[0].level}::${groups[0].trade}` : 'all');
  let visibleGroups = selectedKey === 'all'
    ? groups
    : groups.filter((g) => `${g.level}::${g.trade}` === selectedKey);
  if (visibleGroups.length === 0) visibleGroups = groups.slice(0, 1);

  if (loading) return <div className="p-6 text-slate-500">{t('common.loading')}</div>;

  if (error) {
    return (
      <div className="space-y-6">
        {!embedded && <PageHeader icon={GraduationCap} title={t('students.title')} subtitle={t('dashboard.overview')} />}
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-700 mb-3">{error}</p>
          <button onClick={handleRetry} className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
            <RefreshCw size={16} /> Retry
          </button>
        </div>
      </div>
    );
  }

  const tabs = [
    { key: 'grades' as const, label: 'Grades & Scores', icon: <BarChart3 size={16} /> },
    { key: 'marks' as const, label: t('nav.marks'), icon: <FileText size={16} /> },
    { key: 'attendance' as const, label: t('nav.attendance'), icon: <CalendarCheck size={16} /> },
    { key: 'discipline' as const, label: t('nav.discipline'), icon: <AlertTriangle size={16} /> },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader icon={GraduationCap} title={t('students.title')} subtitle={t('dashboard.overview')} compact={embedded} />

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm p-3 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <label htmlFor="class-select" className="text-sm font-medium text-slate-600">{t('reportCards.course')}:</label>
        <select id="class-select" value={selectedKey}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="w-full sm:w-auto border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
          <option value="all">{t('students.allClasses')} ({students.length})</option>
          {groups.map((g) => (
            <option key={`${g.level}::${g.trade}`} value={`${g.level}::${g.trade}`}>
              {g.level} {g.trade} Students ({g.students.length})
            </option>
          ))}
        </select>
      </div>

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{nameOf(viewing)}</h2>
                <p className="text-sm text-slate-500">{viewing.level || '-'} · {tradeOf(viewing)}</p>
              </div>
              <button onClick={closeView} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            <div className="flex overflow-x-auto border-b border-slate-200">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 px-4 sm:px-6 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
                    activeTab === tab.key ? 'text-sky-600 border-b-2 border-sky-600' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-6">
              {detailLoading ? (
                <p className="text-sm text-slate-500">Loading...</p>
              ) : detailError ? (
                <p className="text-sm text-red-600">{detailError}</p>
              ) : detail ? (
                <>
                  {activeTab === 'grades' && (
                    <div className="space-y-6">
                      <div className="bg-white rounded-lg border border-slate-200">
                        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200">
                          <FileText size={16} className="text-sky-600" />
                          <span className="text-sm font-medium text-slate-700">Assignment & Exam Results</span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead className="bg-slate-50">
                              <tr>
                                <th className="text-left p-3 text-sm font-medium text-slate-500">Type</th>
                                <th className="text-left p-3 text-sm font-medium text-slate-500">Title</th>
                                <th className="text-left p-3 text-sm font-medium text-slate-500">Course</th>
                                <th className="text-left p-3 text-sm font-medium text-slate-500">Score</th>
                                <th className="text-left p-3 text-sm font-medium text-slate-500">Result</th>
                                <th className="text-left p-3 text-sm font-medium text-slate-500">Feedback</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                              {detail.results.map((r) => (
                                <tr key={`${r.type}-${r.id}`} className="hover:bg-slate-50">
                                  <td className="p-3 text-sm text-slate-600">{r.type === 'ASSIGNMENT' ? 'Assignment' : 'Exam'}</td>
                                  <td className="p-3 text-sm font-medium text-slate-900">{r.title}</td>
                                  <td className="p-3 text-sm text-slate-600">{r.courseName || '-'}</td>
                                  <td className="p-3 text-sm text-slate-600">
                                    {r.score != null ? `${r.score}${r.maxScore ? `/${r.maxScore}` : ''}` : '-'}
                                  </td>
                                  <td className="p-3">
                                    <span className={`inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full ${competencyMeta(r.status).classes}`}>
                                      {competencyMeta(r.status).label}
                                    </span>
                                  </td>
                                  <td className="p-3 text-sm text-slate-600">{r.feedback || '-'}</td>
                                </tr>
                              ))}
                              {detail.results.length === 0 && (
                                <tr><td colSpan={6} className="p-3 text-center text-sm text-slate-500">No results yet</td></tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'marks' && (
                    <div className="space-y-4">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                        <h4 className="text-sm font-semibold text-slate-700 mb-3">
                          {editingMarkId ? 'Edit Mark' : 'Add Mark'}
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                          <div className="col-span-2 lg:col-span-1">
                            <label className="block text-xs font-medium text-slate-500 mb-1">Course</label>
                            <select
                              value={markForm.courseId}
                              onChange={(e) => handleMarkCourseChange(e.target.value)}
                              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                            >
                              <option value="">Select course</option>
                              {detail.enrollments.map((en) => (
                                <option key={en.id} value={typeof en.courseId === 'object' ? en.courseId.id : String(en.courseId)}>
                                  {typeof en.courseId === 'object' ? en.courseId.name : `Course #${en.courseId}`}
                                </option>
                              ))}
                              {detail.enrollments.length === 0 && <option disabled>No courses enrolled</option>}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">Score</label>
                            <input type="number" value={markForm.score}
                              onChange={(e) => setMarkForm((prev) => ({ ...prev, score: e.target.value }))}
                              placeholder="e.g. 75"
                              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">Total</label>
                            <input type="number" value={markForm.totalScore}
                              onChange={(e) => setMarkForm((prev) => ({ ...prev, totalScore: e.target.value }))}
                              placeholder="100"
                              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">Term</label>
                            <select value={markForm.term}
                              onChange={(e) => setMarkForm((prev) => ({ ...prev, term: e.target.value }))}
                              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500">
                              <option value="Term 1">Term 1</option>
                              <option value="Term 2">Term 2</option>
                              <option value="Term 3">Term 3</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">Remarks</label>
                            <input type="text" value={markForm.remarks}
                              onChange={(e) => setMarkForm((prev) => ({ ...prev, remarks: e.target.value }))}
                              placeholder="Optional"
                              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                          </div>
                        </div>
                        {markSuggestion && (
                          <div className="mt-3 bg-sky-50 border border-sky-200 rounded-lg p-3 text-sm text-sky-800">
                            <p className="font-medium mb-1">Auto-calculated from graded work</p>
                            <p>
                              {markSuggestion.assignmentScore != null
                                ? <>Assignment {markSuggestion.assignmentScore}/50 ({markSuggestion.assignmentCount} graded)</>
                                : <>No graded assignments</>}
                              {' · '}
                              {markSuggestion.examScore != null
                                ? <>Exam {markSuggestion.examScore}/50 ({markSuggestion.examCount} graded)</>
                                : <>No graded exams</>}
                              {' · '}
                              <span className="font-semibold">Total {markSuggestion.totalScore}/100</span>
                            </p>
                          </div>
                        )}
                        <div className="mt-3 flex items-center gap-3 justify-end">
                          {editingMarkId && (
                            <button onClick={() => { setEditingMarkId(null); setMarkForm(EMPTY_MARK_FORM); setMarkSuggestion(null); }}
                              className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 transition-colors">
                              Cancel
                            </button>
                          )}
                          <button onClick={handleSaveMark} disabled={savingMark || !markForm.courseId || !markForm.score}
                            className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50 transition-colors flex items-center gap-2">
                            <Plus size={16} />
                            {savingMark ? 'Saving...' : editingMarkId ? 'Update' : 'Add Mark'}
                          </button>
                        </div>
                      </div>

                      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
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
                              {detail.marks.map((m) => (
                                <tr key={m.id} className="hover:bg-slate-50">
                                  <td className="p-3 text-sm font-medium text-slate-900">{courseNameOf(m.courseId)}</td>
                                  <td className="p-3 text-sm text-slate-600">
                                    {m.score}
                                    {(m.assignmentScore != null || m.examScore != null) && (
                                      <span className="block text-xs text-slate-400">
                                        A {m.assignmentScore ?? '-'}/50 · E {m.examScore ?? '-'}/50
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-3 text-sm text-slate-600">{m.totalScore ?? 100}</td>
                                  <td className="p-3">
                                    {m.grade ? (
                                      <span className={`inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full ${competencyMeta(m.grade as StudentResult['status']).classes}`}>
                                        {competencyMeta(m.grade as StudentResult['status']).label}
                                      </span>
                                    ) : '-'}
                                  </td>
                                  <td className="p-3 text-sm text-slate-600">{m.term || '-'}</td>
                                  <td className="p-3 text-sm text-slate-600">{m.remarks || '-'}</td>
                                  <td className="p-3">
                                    <div className="flex items-center gap-2">
                                      <button onClick={() => handleEditMark(m)}
                                        className="flex items-center gap-1 text-xs text-sky-600 hover:text-sky-800 transition-colors">
                                        <Pencil size={13} /> Edit
                                      </button>
                                      <button onClick={() => handleDeleteMark(m.id)} disabled={deletingMarkId === m.id}
                                        className="flex items-center gap-1 text-xs text-red-600 hover:text-red-800 transition-colors disabled:opacity-50">
                                        <Trash2 size={13} /> {deletingMarkId === m.id ? '...' : 'Delete'}
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                              {detail.marks.length === 0 && (
                                <tr><td colSpan={7} className="p-3 text-center text-sm text-slate-500">No marks recorded yet</td></tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'attendance' && (
                    <div className="space-y-4">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-slate-50">
                            <tr>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Date</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Course</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Status</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Term</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Remarks</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {detail.attendance.map((a) => (
                              <tr key={a.id} className="hover:bg-slate-50">
                                <td className="p-3 text-sm text-slate-900">
                                  {new Date(a.date).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                                </td>
                                <td className="p-3 text-sm text-slate-600">{courseNameFromAttendance(a.courseId)}</td>
                                <td className="p-3">
                                  <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium border ${ATTENDANCE_STYLES[a.status] || 'text-slate-600 bg-slate-50 border-slate-200'}`}>
                                    {a.status}
                                  </span>
                                </td>
                                <td className="p-3 text-sm text-slate-600">{a.term || '-'}</td>
                                <td className="p-3 text-sm text-slate-600">{a.remarks || '-'}</td>
                              </tr>
                            ))}
                            {detail.attendance.length === 0 && (
                              <tr><td colSpan={5} className="p-3 text-center text-sm text-slate-500">No attendance records found</td></tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {activeTab === 'discipline' && (
                    <div className="overflow-x-auto">
                      <div className="mb-4 flex flex-wrap gap-3">
                        <div className="bg-sky-50 text-sky-700 rounded-lg px-4 py-2 text-sm font-medium">
                          Total: {detail.discipline.reduce((sum, d) => sum + (d.marksDeducted || 0), 0)} / 40 marks deducted
                        </div>
                        <div className="bg-emerald-50 text-emerald-700 rounded-lg px-4 py-2 text-sm font-medium">
                          Remaining: {detail.disciplineRemaining ?? 40} marks
                        </div>
                      </div>
                      <table className="w-full">
                        <thead className="bg-slate-50">
                          <tr>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Date</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Incident</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Marks Removed</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Severity</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Action</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Description</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {detail.discipline.map((d) => (
                            <tr key={d.id} className="hover:bg-slate-50">
                              <td className="p-3 text-sm text-slate-900">{new Date(d.date).toLocaleDateString()}</td>
                              <td className="p-3 text-sm font-medium text-slate-900">{d.incident}</td>
                              <td className="p-3 text-sm font-medium text-rose-600">{d.marksDeducted ?? 0}</td>
                              <td className="p-3">
                                <span className={`inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full ${
                                  d.severity === 'HIGH' || d.severity === 'SEVERE'
                                    ? 'bg-red-50 text-red-700'
                                    : d.severity === 'MEDIUM' || d.severity === 'MODERATE'
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-slate-50 text-slate-700'
                                }`}>
                                  {d.severity || '-'}
                                </span>
                              </td>
                              <td className="p-3 text-sm text-slate-600">{d.action || '-'}</td>
                              <td className="p-3 text-sm text-slate-600">{d.description || '-'}</td>
                            </tr>
                          ))}
                          {detail.discipline.length === 0 && (
                            <tr><td colSpan={6} className="p-3 text-center text-sm text-slate-500">No discipline records</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-slate-500">Loading...</p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500">{t('reportCards.student')}</th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500 hidden sm:table-cell">{t('students.level')}</th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500 hidden md:table-cell">{t('students.trade')}</th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500 hidden lg:table-cell">Submitted</th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500 hidden lg:table-cell">Competent</th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500 hidden lg:table-cell">{t('dashboard.competencyRate')}</th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500">{t('common.status')}</th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleGroups.map((group) => (
                <Fragment key={`${group.level}::${group.trade}`}>
                  <tr className="bg-slate-100">
                    <td colSpan={8} className="px-3 sm:px-4 py-2.5 text-sm font-semibold text-slate-700">
                      {group.level} {group.trade} {t('nav.students')} ({group.students.length})
                    </td>
                  </tr>
                  {group.students.map((s) => {
                    const payload = resultsMap[s.id];
                    const results = payload?.results || [];
                    const graded = results.filter((r) => r.status !== 'PENDING');
                    const passed = results.filter((r) => isPassed(r.status)).length;
                    const passRate = graded.length > 0 ? Math.round((passed / graded.length) * 100) : 0;
                    return (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="p-3 sm:p-4 text-sm font-medium text-slate-900">
                          <button onClick={() => openView(s)}
                            className="flex items-center gap-2 text-slate-900 hover:text-sky-600 transition-colors">
                            <Eye size={16} className="text-slate-400 shrink-0" />
                            <span className="truncate">{nameOf(s)}</span>
                          </button>
                          <span className="sm:hidden text-xs text-slate-500 ml-6 block">{s.level || '-'} &middot; {tradeOf(s)}</span>
                        </td>
                        <td className="p-3 sm:p-4 text-sm text-slate-600 hidden sm:table-cell">{s.level || '-'}</td>
                        <td className="p-3 sm:p-4 text-sm text-slate-600 hidden md:table-cell">{tradeOf(s)}</td>
                        <td className="p-3 sm:p-4 text-sm text-slate-600 hidden lg:table-cell">{results.length}</td>
                        <td className="p-3 sm:p-4 text-sm text-emerald-600 hidden lg:table-cell">{passed}</td>
                        <td className="p-3 sm:p-4 text-sm text-slate-600 hidden lg:table-cell">{graded.length > 0 ? `${passRate}%` : '-'}</td>
                        <td className="p-3 sm:p-4">
                          {s.passedLevel ? (
                            <span className="inline-flex items-center text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">{t('students.promoted')}</span>
                          ) : (
                            <span className="inline-flex items-center text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">{t('students.notPromoted')}</span>
                          )}
                        </td>
                        <td className="p-3 sm:p-4">
                          <div className="flex items-center gap-2 sm:gap-3">
                            <button onClick={() => openView(s)}
                              className="flex items-center gap-1 text-xs sm:text-sm text-sky-600 hover:text-sky-800 transition-colors">
                              <Eye size={14} /> <span className="hidden sm:inline">View</span>
                            </button>
                            <button onClick={() => togglePromotion(s)} disabled={savingId === s.id}
                              className="inline-flex items-center gap-1 text-xs sm:text-sm text-sky-600 hover:text-sky-800 transition-colors disabled:opacity-50">
                              <ArrowUpCircle size={14} />
                              {savingId === s.id ? '...' : s.passedLevel ? 'Undo' : t('students.promote')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </Fragment>
              ))}
              {students.length === 0 && (
                <tr><td colSpan={8} className="p-4 text-center text-sm text-slate-500">No students found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
