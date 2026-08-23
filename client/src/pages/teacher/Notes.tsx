import { useState, useEffect } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { FileText, Upload, Trash2, Edit2, X, File } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import type { Note, Course } from '../../types';

interface FormData {
  title: string;
  description: string;
  file: File | null;
  courseId: string;
}

const emptyForm: FormData = { title: '', description: '', file: null, courseId: '' };

export default function Notes({ embedded = false }: { embedded?: boolean }) {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const teacherId = user?.teacher?.id;
        if (!teacherId) return;
        const [nRes, cRes] = await Promise.all([
          api.get('/notes'),
          api.get(`/courses/teacher/${teacherId}`),
        ]);
        setNotes(nRes.data.notes || []);
        setCourses(cRes.data.courses || []);
      } catch {
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (note: Note) => {
    setEditing(note);
    setForm({
      title: note.title,
      description: note.description || '',
      file: null,
      courseId: note.courseId && typeof note.courseId === 'object' ? note.courseId.id || '' : note.courseId?.toString() || '',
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
      fd.append('courseId', form.courseId || '');
      fd.append('teacherId', teacherId);
      if (form.file) {
        fd.append('file', form.file);
      } else if (editing) {
        fd.append('fileUrl', editing.fileUrl);
      }

      if (editing) {
        await api.put(`/notes/${editing.id}`, fd);
        const nRes = await api.get('/notes');
        setNotes(nRes.data.notes || []);
      } else {
        const res = await api.post('/notes', fd);
        setNotes((prev) => [...(res.data.note ? [res.data.note] : []), ...prev]);
      }
      setForm(emptyForm);
      setShowForm(false);
      setEditing(null);
    } catch {
      setError(editing ? 'Failed to update note' : 'Failed to upload note');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this note?')) return;
    try {
      await api.delete(`/notes/${id}`);
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch {
      setError('Failed to delete note');
    }
  };

  if (loading) return <div className="p-6 text-slate-500">Loading notes...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const uploadBtn = (
    <button
      onClick={openCreate}
      className="flex items-center gap-2 px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors"
    >
      <Upload size={18} />
      Upload Note
    </button>
  );

  return (
    <div className="space-y-6">
      {!embedded ? (
        <PageHeader icon={FileText} title="Notes" subtitle="Create & share course notes" actions={uploadBtn} />
      ) : (
        <div className="flex justify-end">{uploadBtn}</div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit Note' : 'Upload New Note'}</h2>
              <button onClick={() => { setShowForm(false); setEditing(null); }} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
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
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  File {editing && '(leave empty to keep current)'}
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
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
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
                  {editing ? 'Update' : 'Upload'}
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
                <th className="text-left p-4 text-sm font-medium text-slate-500">File Type</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Upload Date</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {notes.map((note) => (
                <tr key={note.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">{note.title}</td>
                  <td className="p-4 text-sm text-slate-600">{note.courseId && typeof note.courseId === 'object' ? note.courseId.name : '-'}</td>
                  <td className="p-4 text-sm text-slate-600">
                    {note.fileUrl ? (
                      <a
                        href={note.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-600 hover:text-sky-800 underline"
                      >
                        {note.fileType || (note.fileUrl?.split('.').pop()?.toUpperCase() || 'View')}
                      </a>
                    ) : '-'}
                  </td>
                  <td className="p-4 text-sm text-slate-600">{new Date(note.createdAt).toLocaleDateString()}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => openEdit(note)}
                        className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors"
                      >
                        <Edit2 size={16} />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(note.id)}
                        className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors"
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {notes.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-sm text-slate-500">No notes found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
