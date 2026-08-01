import { useState, useEffect } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { ClipboardList, Plus, Eye, CheckCircle, Edit2, Trash2, X, File } from 'lucide-react';
import type { Assignment, Course, Submission } from '../../types';

interface FormData {
  title: string;
  description: string;
  dueDate: string;
  maxScore: string;
  courseId: string;
  file: File | null;
}

const emptyForm: FormData = { title: '', description: '', dueDate: '', maxScore: '', courseId: '', file: null };

export default function Assignments() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Assignment | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [selectedSubmissions, setSelectedSubmissions] = useState<{ assignmentId: string; submissions: Submission[] } | null>(null);
  const [gradeForm, setGradeForm] = useState<{ submissionId: string; score: string; feedback: string }>({
    submissionId: '',
    score: '',
    feedback: '',
  });

  const fetchAssignments = async () => {
    try {
      const res = await api.get('/assignments');
      setAssignments(res.data.assignments || []);
    } catch {
      setError('Failed to load assignments');
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const teacherId = user?.teacher?.id;
        if (!teacherId) return;
        const [aRes, cRes] = await Promise.all([
          api.get('/assignments'),
          api.get(`/courses/teacher/${teacherId}`),
        ]);
        setAssignments(aRes.data.assignments || []);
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

  const openEdit = (assignment: Assignment) => {
    setEditing(assignment);
    setForm({
      title: assignment.title,
      description: assignment.description || '',
      dueDate: assignment.dueDate ? assignment.dueDate.slice(0, 10) : '',
      maxScore: assignment.maxScore?.toString() || '',
      courseId: assignment.courseId && typeof assignment.courseId === 'object' ? assignment.courseId.id || '' : assignment.courseId?.toString() || '',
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
      fd.append('dueDate', form.dueDate);
      fd.append('maxScore', form.maxScore);
      fd.append('courseId', form.courseId || '');
      fd.append('teacherId', teacherId);
      if (form.file) {
        fd.append('file', form.file);
      } else if (editing && editing.fileUrl) {
        fd.append('fileUrl', editing.fileUrl);
      }

      if (editing) {
        await api.put(`/assignments/${editing.id}`, fd);
        await fetchAssignments();
      } else {
        const res = await api.post('/assignments', fd);
        setAssignments((prev) => [...(res.data.assignment ? [res.data.assignment] : []), ...prev]);
      }
      setForm(emptyForm);
      setShowForm(false);
      setEditing(null);
    } catch {
      setError(editing ? 'Failed to update assignment' : 'Failed to create assignment');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this assignment?')) return;
    try {
      await api.delete(`/assignments/${id}`);
      setAssignments((prev) => prev.filter((a) => a.id !== id));
    } catch {
      setError('Failed to delete assignment');
    }
  };

  const viewSubmissions = async (assignmentId: string) => {
    try {
      const res = await api.get(`/assignments/${assignmentId}/submissions`);
      setSelectedSubmissions({
        assignmentId,
        submissions: res.data.submissions || [],
      });
      setGradeForm({ submissionId: '', score: '', feedback: '' });
    } catch {
      setError('Failed to load submissions');
    }
  };

  const handleGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put(`/assignments/submission/${gradeForm.submissionId}/grade`, {
        score: Number(gradeForm.score),
        feedback: gradeForm.feedback,
      });
      setSelectedSubmissions(null);
      fetchAssignments();
    } catch {
      setError('Failed to grade submission');
    }
  };

  if (loading) return <div className="p-6 text-slate-500">Loading assignments...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ClipboardList className="text-indigo-600" size={28} />
          <h1 className="text-2xl font-bold text-slate-900">Assignments</h1>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          <Plus size={18} />
          Create Assignment
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit Assignment' : 'New Assignment'}</h2>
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
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Course</label>
                  <select
                    value={form.courseId}
                    onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                      {[{ id: '', name: 'Select course' }, ...courses].map((c: { id: string; name: string }) => (
                      <option key={c.id || 'placeholder-course'} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Max Score</label>
                  <input
                    type="number"
                    value={form.maxScore}
                    onChange={(e) => setForm({ ...form, maxScore: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    File {editing && '(leave empty to keep current)'}
                  </label>
                  <label className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-indigo-400 transition-colors">
                    <File size={20} className="text-slate-400" />
                    <span className="text-sm text-slate-500">
                      {form.file ? form.file.name : (editing ? 'Click to replace file' : 'Click to attach file')}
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
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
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
                <th className="text-left p-4 text-sm font-medium text-slate-500">Due Date</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Submissions</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {assignments.map((assignment) => (
                <tr key={assignment.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">{assignment.title}</td>
                  <td className="p-4 text-sm text-slate-600">{assignment.courseId && typeof assignment.courseId === 'object' ? assignment.courseId.name : '-'}</td>
                  <td className="p-4 text-sm text-slate-600">
                    {assignment.dueDate ? new Date(assignment.dueDate).toLocaleDateString() : '-'}
                  </td>
                  <td className="p-4 text-sm text-slate-600">{assignment._count?.submissions ?? 0}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => viewSubmissions(assignment.id)}
                        className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 transition-colors"
                      >
                        <Eye size={16} />
                        Submissions
                      </button>
                      <button
                        onClick={() => openEdit(assignment)}
                        className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 transition-colors"
                      >
                        <Edit2 size={16} />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(assignment.id)}
                        className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors"
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {assignments.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-sm text-slate-500">No assignments found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedSubmissions && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">Submissions</h2>
              <button
                onClick={() => setSelectedSubmissions(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>
            {selectedSubmissions.submissions.length === 0 ? (
              <p className="text-sm text-slate-500">No submissions yet</p>
            ) : (
              <div className="space-y-4">
                {selectedSubmissions.submissions.map((sub) => (
                  <div key={sub.id} className="border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-sm font-medium text-slate-900">
                        {sub.student?.userId && typeof sub.student.userId === 'object' ? `${sub.student.userId.firstName} ${sub.student.userId.lastName}` : '-'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {new Date(sub.submittedAt).toLocaleString()}
                      </div>
                    </div>
                    {sub.fileUrl && (
                      <div className="mb-2">
                        <a
                          href={sub.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 underline"
                        >
                          <File size={14} /> View Submission
                        </a>
                      </div>
                    )}
                    {sub.score !== null && sub.score !== undefined && (
                      <div className="text-sm text-slate-600 mb-2">Score: {sub.score} / {sub.assignment?.maxScore || '-'}</div>
                    )}
                    {sub.feedback && <div className="text-sm text-slate-500 mb-2">Feedback: {sub.feedback}</div>}
                    {sub.score === null || sub.score === undefined ? (
                      <form onSubmit={handleGrade} className="flex flex-col sm:flex-row gap-2 mt-2">
                        <input
                          type="number"
                          placeholder="Score"
                          required
                          value={gradeForm.submissionId === sub.id ? gradeForm.score : ''}
                          onChange={(e) => setGradeForm({ submissionId: sub.id, score: e.target.value, feedback: gradeForm.feedback })}
                          className="w-24 border border-slate-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        <input
                          type="text"
                          placeholder="Feedback"
                          value={gradeForm.submissionId === sub.id ? gradeForm.feedback : ''}
                          onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
                          className="flex-1 border border-slate-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        <button
                          type="submit"
                          className="flex items-center gap-1 px-3 py-1 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700 transition-colors"
                        >
                          <CheckCircle size={14} />
                          Grade
                        </button>
                      </form>
                    ) : (
                      <div className="text-xs text-emerald-600 font-medium">Graded</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
