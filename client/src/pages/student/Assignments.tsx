import { useState, useEffect } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { ClipboardList, Upload, CheckCircle, Clock, File } from 'lucide-react';
import type { Assignment, Submission } from '../../types';

interface AssignmentWithStatus extends Assignment {
  courseName?: string;
  submission?: Submission | null;
}

export default function Assignments() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<AssignmentWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [selected, setSelected] = useState<AssignmentWithStatus | null>(null);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const studentId = user?.student?.id;
        if (!studentId) return;

        const enrollRes = await api.get(`/enrollments/student/${studentId}`);
        const enrollments = enrollRes.data.enrollments || [];

        const allAssignments: AssignmentWithStatus[] = [];
        for (const enrollment of enrollments) {
          const courseId = enrollment.courseId || enrollment.course?.id;
          if (!courseId) continue;
          const aRes = await api.get(`/assignments/course/${courseId}`);
          const list = aRes.data.assignments || [];
          for (const a of list) {
            allAssignments.push({
              ...a,
              courseName: enrollment.course?.name || 'Unknown',
              submission: null,
            });
          }
        }
        setAssignments(allAssignments);
      } catch {
        setError('Failed to load assignments');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  const handleSubmit = async (assignmentId: string) => {
    if (!file) return;
    setSubmitting(assignmentId);
    try {
      const studentId = user?.student?.id;
      if (!studentId) return;

      const fd = new FormData();
      fd.append('studentId', studentId);
      fd.append('file', file);

      const res = await api.post(`/assignments/${assignmentId}/submit`, fd);
      const submission = res.data.submission;

      setAssignments((prev) =>
        prev.map((a) =>
          a.id === assignmentId ? { ...a, submission } : a
        )
      );
      setSelected(null);
      setFile(null);
    } catch {
      setError('Failed to submit assignment');
    } finally {
      setSubmitting(null);
    }
  };

  const isOverdue = (dueDate?: string) => {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date();
  };

  if (loading) return <div className="p-6 text-slate-500">Loading assignments...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <ClipboardList className="text-indigo-600" size={28} />
        <h1 className="text-2xl font-bold text-slate-900">Assignments</h1>
      </div>

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Title</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Course</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Due Date</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Status</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Score</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {assignments.map((a) => {
                const submitted = !!a.submission;
                const overdue = isOverdue(a.dueDate) && !submitted;
                return (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="p-4 text-sm font-medium text-slate-900">{a.title}</td>
                    <td className="p-4 text-sm text-slate-600">{a.courseName}</td>
                    <td className="p-4 text-sm text-slate-600">
                      {a.dueDate ? new Date(a.dueDate).toLocaleDateString() : '-'}
                      {overdue && <span className="ml-2 text-xs text-red-500">Overdue</span>}
                    </td>
                    <td className="p-4">
                      {submitted ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                          <CheckCircle size={12} /> Submitted
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
                          <Clock size={12} /> Pending
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-sm text-slate-600">
                      {a.submission?.score != null ? `${a.submission.score}${a.maxScore ? `/${a.maxScore}` : ''}` : '-'}
                    </td>
                    <td className="p-4">
                      {!submitted ? (
                        <button
                          onClick={() => setSelected(a)}
                          className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 transition-colors"
                        >
                          <Upload size={16} /> Submit
                        </button>
                      ) : (
                        <span className="text-sm text-slate-400">Done</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {assignments.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-sm text-slate-500">No assignments found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => { setSelected(null); setFile(null); }}>
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-slate-900">Submit: {selected.title}</h3>
            {selected.description && (
              <p className="text-sm text-slate-600 mt-2">{selected.description}</p>
            )}
            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 mb-1">File</label>
              <label className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-indigo-400 transition-colors">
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
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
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
