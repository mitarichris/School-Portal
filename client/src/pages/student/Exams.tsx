import { useState, useEffect } from 'react';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { useAuth } from '../../context/useAuth';
import { BookMarked, Upload, CheckCircle, Clock, File, Eye } from 'lucide-react';
import type { Exam, ExamSubmission } from '../../types';

interface ExamWithStatus extends Exam {
  submission?: ExamSubmission | null;
}

const EXAM_WINDOW_HOURS = 3;

const deadlineOf = (exam: Exam): Date | null => {
  if (!exam.examDate) return null;
  const d = new Date(exam.examDate);
  return new Date(d.getTime() + EXAM_WINDOW_HOURS * 60 * 60 * 1000);
};

function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function Countdown({ deadline }: { deadline: Date | null }) {
  const now = useNow();
  if (!deadline) return null;
  const diff = deadline.getTime() - now;
  if (diff <= 0) return <span className="text-xs font-medium text-red-500">Expired</span>;
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${hours === 0 ? 'text-red-600 bg-red-50' : 'text-sky-700 bg-sky-50'}`}>
      <Clock size={12} /> {hours}h {pad(minutes)}m {pad(seconds)}s
    </span>
  );
}

export default function Exams({ embedded = false }: { embedded?: boolean }) {
  const { user } = useAuth();
  const [exams, setExams] = useState<ExamWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [selected, setSelected] = useState<ExamWithStatus | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const now = useNow();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const studentId = user?.student?.id;
        if (!studentId) return;

        const [eRes, sRes] = await Promise.all([
          api.get('/exams'),
          api.get(`/students/${studentId}`).catch(() => ({ data: { student: { examSubmissions: [] } } })),
        ]);
        const examSubmissions = sRes.data.student?.examSubmissions || [];
        const submissionMap: Record<string, ExamSubmission> = {};
        for (const sub of examSubmissions) {
          const subExam = sub.examId as unknown;
          if (subExam && typeof subExam === 'object' && (subExam as { id?: string }).id) {
            submissionMap[(subExam as { id: string }).id] = sub;
          }
        }
        const list = (eRes.data.exams || []).map((e: Exam) => ({
          ...e,
          submission: submissionMap[e.id] || null,
        }));
        setExams(list);
      } catch {
        setError('Failed to load exams');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  const handleSubmit = async (examId: string) => {
    if (!file) return;
    setSubmitting(examId);
    try {
      const fd = new FormData();
      fd.append('file', file);

      const res = await api.post(`/exams/${examId}/submit`, fd);
      const submission = res.data.submission;

      setExams((prev) => prev.map((e) => (e.id === examId ? { ...e, submission } : e)));
      setSelected(null);
      setFile(null);
    } catch {
      setError('Failed to submit exam');
    } finally {
      setSubmitting(null);
    }
  };

  if (loading) return <div className="p-6 text-slate-500">Loading exams...</div>;

  const courseName = (exam: Exam) =>
    exam.courseId && typeof exam.courseId === 'object' ? exam.courseId.name : 'Unknown';

  return (
    <div className="space-y-6">
      {!embedded && <PageHeader icon={BookMarked} title="Exams" subtitle="Upcoming & past exams" />}

      <p className="text-sm text-slate-500">
        Exams must be submitted within {EXAM_WINDOW_HOURS} hours of the scheduled date.
      </p>

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Title</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Course</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Date</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Deadline</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Max Score</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Status</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Score</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {exams.map((e) => {
                const submitted = !!e.submission;
                const deadline = deadlineOf(e);
                const expired = deadline ? deadline.getTime() < now : false;
                const canSubmit = !submitted && !expired;
                return (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="p-4 text-sm font-medium text-slate-900">{e.title}</td>
                    <td className="p-4 text-sm text-slate-600">{courseName(e)}</td>
                    <td className="p-4 text-sm text-slate-600">
                      {e.examDate ? new Date(e.examDate).toLocaleDateString() : '-'}
                    </td>
                    <td className="p-4">
                      {submitted ? (
                        <span className="text-xs text-slate-400">Submitted</span>
                      ) : (
                        <Countdown deadline={deadline} />
                      )}
                    </td>
                    <td className="p-4 text-sm text-slate-600">{e.maxScore ?? '-'}</td>
                    <td className="p-4">
                      {submitted ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                          <CheckCircle size={12} /> Submitted
                        </span>
                      ) : expired ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 bg-red-50 px-2.5 py-1 rounded-full">
                          <Clock size={12} /> Missed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
                          <Clock size={12} /> Pending
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-sm text-slate-600">
                      {e.submission?.score != null ? `${e.submission.score}${e.maxScore ? `/${e.maxScore}` : ''}` : '-'}
                      {e.submission?.fileUrl && (
                        <a
                          href={e.submission.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-xs text-sky-600 hover:text-sky-800 underline mt-1"
                        >
                          Submitted file
                        </a>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        {e.fileUrl && (
                          <a
                            href={e.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors"
                            title="Review for studying"
                          >
                            <Eye size={16} /> Review
                          </a>
                        )}
                        {submitted ? (
                          <span className="text-sm text-slate-400">Done</span>
                        ) : expired ? (
                          <span className="text-sm text-slate-400">Missed</span>
                        ) : canSubmit ? (
                          <button
                            onClick={() => setSelected(e)}
                            className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors"
                          >
                            <Upload size={16} /> Submit
                          </button>
                        ) : (
                          <span className="text-sm text-slate-400">Coming soon</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {exams.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-4 text-center text-sm text-slate-500">No exams found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => { setSelected(null); setFile(null); }}>
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-slate-900">
              Submit: {selected.title}
            </h3>
            {selected.description && (
              <p className="text-sm text-slate-600 mt-2">{selected.description}</p>
            )}
            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 mb-1">File</label>
              <label className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-sky-400 transition-colors">
                <File size={20} className="text-slate-400" />
                <span className="text-sm text-slate-500">
                  {file ? file.name : 'Click to browse files'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.jpg,.jpeg,.png,.gif,.zip,.rar"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>
            <div className="mt-6 flex items-center gap-3 justify-end">
              <button
                onClick={() => { setSelected(null); setFile(null); }}
                className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleSubmit(selected.id)}
                disabled={!file || submitting === selected.id}
                className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                {submitting === selected.id ? (
                  'Submitting...'
                ) : (
                  <>
                    <Upload size={16} /> Submit
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
