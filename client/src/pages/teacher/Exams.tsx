import { useState, useEffect } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { GraduationCap, Plus, Edit2, Trash2, X } from 'lucide-react';
import type { Exam, Course } from '../../types';

interface FormData {
  title: string;
  description: string;
  examDate: string;
  duration: string;
  maxScore: string;
  type: string;
  courseId: string;
}

const emptyForm: FormData = { title: '', description: '', examDate: '', duration: '', maxScore: '', type: '', courseId: '' };

export default function Exams() {
  const { user } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Exam | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);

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
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const teacherId = user?.teacher?.id;
      if (!teacherId) return;

      const payload = {
        title: form.title,
        description: form.description,
        examDate: form.examDate,
        duration: form.duration ? Number(form.duration) : undefined,
        maxScore: form.maxScore ? Number(form.maxScore) : undefined,
        type: form.type || undefined,
        courseId: form.courseId || undefined,
        teacherId,
      };

      if (editing) {
        await api.put(`/exams/${editing.id}`, payload);
        const eRes = await api.get('/exams');
        setExams(eRes.data.exams || []);
      } else {
        const res = await api.post('/exams', payload);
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

  if (loading) return <div className="p-6 text-slate-500">Loading exams...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <GraduationCap className="text-indigo-600" size={28} />
          <h1 className="text-2xl font-bold text-slate-900">Exams</h1>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          <Plus size={18} />
          Create Exam
        </button>
      </div>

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
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Duration (min)</label>
                  <input
                    type="number"
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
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
                <th className="text-left p-4 text-sm font-medium text-slate-500">Date</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Max Score</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {exams.map((exam) => (
                <tr key={exam.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">{exam.title}</td>
                  <td className="p-4 text-sm text-slate-600">{exam.courseId && typeof exam.courseId === 'object' ? exam.courseId.name : '-'}</td>
                  <td className="p-4 text-sm text-slate-600">
                    {exam.examDate ? new Date(exam.examDate).toLocaleDateString() : '-'}
                  </td>
                  <td className="p-4 text-sm text-slate-600">{exam.maxScore ?? '-'}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => openEdit(exam)}
                        className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 transition-colors"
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
                  <td colSpan={5} className="p-4 text-center text-sm text-slate-500">No exams found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
