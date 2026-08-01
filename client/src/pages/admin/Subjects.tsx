import { useState, useEffect } from 'react';
import api from '../../api/client';
import { Book, Eye } from 'lucide-react';
import type { Subject } from '../../types';

export default function Subjects() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const res = await api.get('/subjects');
        setSubjects(res.data.subjects || []);
      } catch {
        setError('Failed to load subjects');
      } finally {
        setLoading(false);
      }
    };
    fetchSubjects();
  }, []);

  if (loading) return <div className="p-6 text-slate-500">Loading subjects...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Book className="text-indigo-600" size={28} />
        <h1 className="text-2xl font-bold text-slate-900">Subjects</h1>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Name</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Code</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Trade</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Credits</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {subjects.map((subject) => (
                <tr key={subject.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">{subject.name}</td>
                  <td className="p-4 text-sm text-slate-600">{subject.code}</td>
                  <td className="p-4 text-sm text-slate-600">{subject.department?.name || '-'}</td>
                  <td className="p-4 text-sm text-slate-600">{subject.credits ?? '-'}</td>
                  <td className="p-4">
                    <button className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 transition-colors">
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))}
              {subjects.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-sm text-slate-500">No subjects found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
