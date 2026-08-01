import { useState, useEffect } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { BarChart3 } from 'lucide-react';
import type { Mark } from '../../types';

export default function Results() {
  const { user } = useAuth();
  const [marks, setMarks] = useState<Mark[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const studentId = user?.student?.id;
        if (!studentId) return;

        const res = await api.get(`/marks/student/${studentId}`);
        setMarks(res.data.marks || []);
      } catch {
        setError('Failed to load results');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  if (loading) return <div className="p-6 text-slate-500">Loading results...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const totalScore = marks.reduce((sum, m) => sum + m.score, 0);
  const totalMax = marks.reduce((sum, m) => sum + (m.totalScore ?? 100), 0);
  const average = marks.length > 0 ? (totalScore / marks.length) : 0;
  const averagePercent = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;

  const stats = [
    { label: 'Total Subjects', value: marks.length },
    { label: 'Total Score', value: totalScore },
    { label: 'Average', value: average.toFixed(1) },
    { label: 'Overall %', value: `${averagePercent}%` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <BarChart3 className="text-indigo-600" size={28} />
        <h1 className="text-2xl font-bold text-slate-900">My Results</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-xl shadow-sm p-6">
            <p className="text-sm text-slate-500">{s.label}</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Subject</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Score</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Total</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Grade</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Term</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {marks.map((mark) => (
                <tr key={mark.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">{mark.subject?.name || `Subject #${mark.subjectId}`}</td>
                  <td className="p-4 text-sm text-slate-600">{mark.score}</td>
                  <td className="p-4 text-sm text-slate-600">{mark.totalScore ?? 100}</td>
                  <td className="p-4">
                    <span className={`inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full ${
                      !mark.grade || mark.grade === 'F'
                        ? 'bg-red-50 text-red-700'
                        : mark.grade === 'A' || mark.grade === 'B'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}>
                      {mark.grade || '-'}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-slate-600">{mark.term || '-'}</td>
                  <td className="p-4 text-sm text-slate-600">{mark.remarks || '-'}</td>
                </tr>
              ))}
              {marks.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-sm text-slate-500">No results found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
