import { useState, useEffect } from 'react';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { FileText } from 'lucide-react';
import type { Note } from '../../types';

export default function Notes({ embedded = false }: { embedded?: boolean }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.get('/notes');
        setNotes(res.data.notes || []);
      } catch {
        setError('Failed to load notes');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="p-6 text-slate-500">Loading notes...</div>;

  return (
    <div className="space-y-6">
      {!embedded && <PageHeader icon={FileText} title="Notes" subtitle="Notes shared by your teachers" />}

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Title</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Course</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">File</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Uploaded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {notes.map((note) => (
                <tr key={note.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">{note.title}</td>
                  <td className="p-4 text-sm text-slate-600">
                    {note.courseId && typeof note.courseId === 'object' ? note.courseId.name : '-'}
                  </td>
                  <td className="p-4 text-sm text-slate-600">
                    {note.fileUrl ? (
                      <a
                        href={note.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-600 hover:text-sky-800 underline"
                      >
                        {note.fileType || (note.fileUrl.split('.').pop()?.toUpperCase() || 'View')}
                      </a>
                    ) : '-'}
                  </td>
                  <td className="p-4 text-sm text-slate-600">{new Date(note.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
              {notes.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-sm text-slate-500">No notes found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
