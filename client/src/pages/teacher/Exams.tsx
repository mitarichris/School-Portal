import { useState, useEffect } from 'react';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { useAuth } from '../../context/useAuth';
import { GraduationCap, Plus, Edit2, Trash2, X, File, Eye, CheckCircle, Clock } from 'lucide-react';
import type { Exam, Course, RosterEntry } from '../../types';
import { computeCompetency, competencyMeta } from '../../utils/competency';

interface FormData {
  title: string;
  description: string;
  examDate: string;
  duration: string;
  maxScore: string;
  type: string;
  courseId: string;
  fileUrl: string;
  file: File | null;
}

const emptyForm: FormData = { title: '', description: '', examDate: '', duration: '', maxScore: '', type: '', courseId: '', fileUrl: '', file: null };

export default function Exams({ embedded = false }: { embedded?: boolean }) {
  const { user } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Exam | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [selectedRoster, setSelectedRoster] = useState<{ examId: string; title: string; entries: RosterEntry[] } | null>(null);
  const [gradeForm, setGradeForm] = useState<{ submissionId: string; score: string; feedback: string }>({
    submissionId: '',
    score: '',
    feedback: '',
  });

  const fetchExams = async () => {
    const eRes = await api.get('/exams');
    setExams(eRes.data.exams || []);
  };

  useEffect(() => {
    const init = async () => {
      try {
        const teacherId = user?.teacher?.id;
        if (!teacherId) return;
        const [eRes, cRes] = await Promise.all([
          api.get('/exams'),
          api.get(`/courses/teacher/${teacherId}`),
        ]);
        setExams(eRes.data.exams || []);
        setCourses(cRes.data.courses || []);
      } catch {
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [user]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (exam: Exam) => {
    setEditing(exam);
    setForm({
      title: exam.title,
      description: exam.description || '',
      examDate: exam.examDate ? exam.examDate.slice(0, 10) : '',
      duration: exam.duration?.toString() || '',
      maxScore: exam.maxScore?.toString() || '',
      type: exam.type || '',
      courseId: exam.courseId && typeof exam.courseId === 'object' ? exam.courseId.id || '' : exam.courseId?.toString() || '',
      fileUrl: exam.fileUrl || '',
      file: null,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const teacherId = user?.teacher?.id;
      if (!teacherId) return;

      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('examDate', form.examDate);
      fd.append('duration', form.duration);
      fd.append('maxScore', form.maxScore);
      fd.append('type', form.type);
      fd.append('courseId', form.courseId || '');
      fd.append('teacherId', teacherId);
      if (form.file) {
        fd.append('file', form.file);
      } else if (editing) {
        fd.append('fileUrl', editing.fileUrl || '');
      }

      if (editing) {
        await api.put(`/exams/${editing.id}`, fd);
        const eRes = await api.get('/exams');
        setExams(eRes.data.exams || []);
      } else {
        const res = await api.post('/exams', fd);
        setExams((prev) => [...(res.data.exam ? [res.data.exam] : []), ...prev]);
      }
      setForm(emptyForm);
      setShowForm(false);
      setEditing(null);
    } catch {
      setError(editing ? 'Failed to update exam' : 'Failed to create exam');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this exam?')) return;
    try {
      await api.delete(`/exams/${id}`);
      setExams((prev) => prev.filter((e) => e.id !== id));
    } catch {
      setError('Failed to delete exam');
    }
  };

  const viewSubmissions = async (exam: Exam) => {
    try {
      const res = await api.get(`/exams/${exam.id}/students`);
      setSelectedRoster({
        examId: exam.id,
        title: exam.title,
        entries: res.data.roster || [],
      });
      setGradeForm({ submissionId: '', score: '', feedback: '' });
    } catch {
      setError('Failed to load submissions');
    }
  };

  const handleGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put(`/exams/submission/${gradeForm.submissionId}/grade`, {
        score: Number(gradeForm.score),
        feedback: gradeForm.feedback,
      });
      const maxScore = selectedRoster ? (exams.find((a) => a.id === selectedRoster.examId)?.maxScore ?? null) : null;
      setSelectedRoster((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          entries: prev.entries.map((entry) => {
            if (entry.submission?.id === gradeForm.submissionId) {
              return {
                ...entry,
                submission: { ...entry.submission, score: Number(gradeForm.score), feedback: gradeForm.feedback, gradedAt: new Date().toISOString() },
                passed: computeCompetency(Number(gradeForm.score), maxScore),
              };
            }
            return entry;
          }),
        };
      });
      setGradeForm({ submissionId: '', score: '', feedback: '' });
      fetchExams();
    } catch {
      setError('Failed to grade submission');
    }
  };

  if (loading) return <div className="p-6 text-slate-500">Loading exams...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const createBtn = (
    <button
      onClick={openCreate}
      className="flex items-center gap-2 px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors"
    >
      <Plus size={18} />
      Create Exam
    </button>
  );

  return (
    <div className="space-y-6">
      {!embedded ? (
        <PageHeader icon={GraduationCap} title="Exams" subtitle="Manage exams for your courses" actions={createBtn} />
      ) : (
        <div className="flex justify-end">{createBtn}</div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit Exam' : 'New Exam'}</h2>
              <button onClick={() => { setShowForm(false); setEditing(null); }} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="">Select type</option>
                    <option value="MIDTERM">Midterm</option>
                    <option value="FINAL">Final</option>
                    <option value="QUIZ">Quiz</option>
                    <option value="PRACTICAL">Practical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Course</label>
                  <select
                    value={form.courseId}
                    onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                      {[{ id: '', name: 'Select course' }, ...courses].map((c: { id: string; name: string }) => (
                      <option key={c.id || 'placeholder-course'} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Exam Date</label>
                  <input
                    type="date"
                    value={form.examDate}
                    onChange={(e) => setForm({ ...form, examDate: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Duration (min)</label>
                  <input
                    type="number"
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Max Score</label>
                  <input
                    type="number"
                    value={form.maxScore}
                    onChange={(e) => setForm({ ...form, maxScore: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Exam File {editing && '(leave empty to keep current)'}
                  </label>
                  <label className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-sky-400 transition-colors">
                    <File size={20} className="text-slate-400" />
                    <span className="text-sm text-slate-500">
                      {form.file ? form.file.name : (editing ? 'Click to replace file' : 'Click to browse files')}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.jpg,.jpeg,.png,.gif,.zip,.rar"
                      onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={3}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowForm(false); setEditing(null); }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors"
                >
                  {editing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Title</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Course</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">File</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Date</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Max Score</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Submissions</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {exams.map((exam) => (
                <tr key={exam.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">{exam.title}</td>
                  <td className="p-4 text-sm text-slate-600">{exam.courseId && typeof exam.courseId === 'object' ? exam.courseId.name : '-'}</td>
                  <td className="p-4 text-sm text-slate-600">
                    {exam.fileUrl ? (
                      <a
                        href={exam.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-600 hover:text-sky-800 underline"
                      >
                        {exam.fileType || (exam.fileUrl?.split('.').pop()?.toUpperCase() || 'View')}
                      </a>
                    ) : '-'}
                  </td>
                  <td className="p-4 text-sm text-slate-600">
                    {exam.examDate ? new Date(exam.examDate).toLocaleDateString() : '-'}
                  </td>
                  <td className="p-4 text-sm text-slate-600">{exam.maxScore ?? '-'}</td>
                  <td className="p-4 text-sm text-slate-600">
                    <span className="font-medium text-slate-900">{exam._count?.submissions ?? 0}</span>
                    <button
                      onClick={() => viewSubmissions(exam)}
                      className="ml-3 inline-flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors"
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => openEdit(exam)}
                        className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors"
                      >
                        <Edit2 size={16} />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(exam.id)}
                        className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors"
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {exams.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-sm text-slate-500">No exams found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedRoster && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-4xl w-full mx-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Students - {selectedRoster.title}</h2>
                <p className="text-sm text-slate-500">
                  {selectedRoster.entries.filter((e) => e.status === 'SUBMITTED').length} submitted ·{' '}
                  {selectedRoster.entries.filter((e) => e.status === 'NOT_SUBMITTED').length} not submitted
                </p>
              </div>
              <button
                onClick={() => setSelectedRoster(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left p-3 text-sm font-medium text-slate-500">Student</th>
                    <th className="text-left p-3 text-sm font-medium text-slate-500">Level</th>
                    <th className="text-left p-3 text-sm font-medium text-slate-500">Trade</th>
                    <th className="text-left p-3 text-sm font-medium text-slate-500">Status</th>
                    <th className="text-left p-3 text-sm font-medium text-slate-500">File</th>
                    <th className="text-left p-3 text-sm font-medium text-slate-500">Score</th>
                    <th className="text-left p-3 text-sm font-medium text-slate-500">Result</th>
                    <th className="text-left p-3 text-sm font-medium text-slate-500">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {selectedRoster.entries.map((entry) => {
                    const sub = entry.submission;
                    const graded = !!sub && sub.score !== null && sub.score !== undefined;
                    return (
                      <tr key={entry.student.id} className="hover:bg-slate-50">
                        <td className="p-3 text-sm font-medium text-slate-900">{entry.student.name}</td>
                        <td className="p-3 text-sm text-slate-600">{entry.student.level || '-'}</td>
                        <td className="p-3 text-sm text-slate-600">{entry.student.trade || '-'}</td>
                        <td className="p-3">
                          {entry.status === 'SUBMITTED' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                              <CheckCircle size={12} /> Submitted
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
                              <Clock size={12} /> Not submitted
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-sm">
                          {sub?.fileUrl ? (
                            <a
                              href={sub.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-sky-600 hover:text-sky-800 underline"
                            >
                              <File size={14} /> View
                            </a>
                          ) : '-'}
                        </td>
                        <td className="p-3 text-sm text-slate-600">
                          {graded ? `${sub.score}${exams.find((e) => e.id === selectedRoster.examId)?.maxScore ? `/${exams.find((e) => e.id === selectedRoster.examId)?.maxScore}` : ''}` : '-'}
                        </td>
                        <td className="p-3">
                          {entry.passed && (
                            <span className={`inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full ${competencyMeta(entry.passed).classes}`}>
                              {competencyMeta(entry.passed).label}
                            </span>
                          )}
                          {!entry.passed && (
                            <span className="text-xs text-slate-400">-</span>
                          )}
                        </td>
                        <td className="p-3">
                          {sub && !graded ? (
                            <form onSubmit={handleGrade} className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="number"
                                placeholder="Score"
                                required
                                value={gradeForm.submissionId === sub.id ? gradeForm.score : ''}
                                onChange={(e) => setGradeForm({ submissionId: sub.id, score: e.target.value, feedback: gradeForm.feedback })}
                                className="w-24 border border-slate-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                              />
                              <input
                                type="text"
                                placeholder="Feedback"
                                value={gradeForm.submissionId === sub.id ? gradeForm.feedback : ''}
                                onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
                                className="flex-1 border border-slate-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                              />
                              <button
                                type="submit"
                                className="flex items-center gap-1 px-3 py-1 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700 transition-colors"
                              >
                                <CheckCircle size={14} />
                                Grade
                              </button>
                            </form>
                          ) : sub && graded ? (
                            <span className="text-xs text-emerald-600 font-medium">Graded</span>
                          ) : (
                            <span className="text-xs text-slate-400">No submission</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {selectedRoster.entries.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-4 text-center text-sm text-slate-500">No students enrolled in this course</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
