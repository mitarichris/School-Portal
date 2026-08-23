import { useState, useEffect } from 'react';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { useAuth } from '../../context/useAuth';
import { BarChart3, FileText } from 'lucide-react';
import type { StudentResult } from '../../types';
import { competencyMeta, isPassed } from '../../utils/competency';

export default function Results() {
  const { user } = useAuth();
  const [results, setResults] = useState<StudentResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const studentId = user?.student?.id;
        if (!studentId) return;

        const res = await api.get(`/students/${studentId}/results`);
        setResults(res.data.results || []);
      } catch {
        setError('Failed to load results');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  const resultBadge = (status: StudentResult['status']) => {
    const meta = competencyMeta(status);
    return (
      <span className={`inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full ${meta.classes}`}>
        {meta.label}
      </span>
    );
  };

  if (loading) return <div className="p-6 text-slate-500">Loading results...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const assignments = results.filter((r) => r.type === 'ASSIGNMENT');
  const exams = results.filter((r) => r.type === 'EXAM');
  const graded = results.filter((r) => r.status !== 'PENDING');
  const passed = results.filter((r) => isPassed(r.status));

  const stats = [
    { label: 'Submitted', value: results.length },
    { label: 'Graded', value: graded.length },
    { label: 'Competent', value: passed.length },
    { label: 'Not Yet Competent', value: graded.length - passed.length },
  ];

  const renderTable = (list: StudentResult[]) => (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left p-4 text-sm font-medium text-slate-500">Title</th>
              <th className="text-left p-4 text-sm font-medium text-slate-500">Course</th>
              <th className="text-left p-4 text-sm font-medium text-slate-500">Score</th>
              <th className="text-left p-4 text-sm font-medium text-slate-500">Result</th>
              <th className="text-left p-4 text-sm font-medium text-slate-500">Feedback</th>
              <th className="text-left p-4 text-sm font-medium text-slate-500">Submitted</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {list.map((r) => (
              <tr key={`${r.type}-${r.id}`} className="hover:bg-slate-50">
                <td className="p-4 text-sm font-medium text-slate-900">{r.title}</td>
                <td className="p-4 text-sm text-slate-600">{r.courseName || '-'}</td>
                <td className="p-4 text-sm text-slate-600">
                  {r.score != null ? `${r.score}${r.maxScore ? `/${r.maxScore}` : ''}` : '-'}
                </td>
                <td className="p-4">{resultBadge(r.status)}</td>
                <td className="p-4 text-sm text-slate-600">{r.feedback || '-'}</td>
                <td className="p-4 text-sm text-slate-600">
                  {r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : '-'}
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-sm text-slate-500">No results yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader icon={BarChart3} title="My Results" subtitle="Your competency results" />

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-xl shadow-sm p-6">
            <p className="text-sm text-slate-500">{s.label}</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <FileText size={18} className="text-sky-600" />
        <h2 className="text-lg font-semibold text-slate-900">Assignment Results</h2>
      </div>
      {renderTable(assignments)}

      <div className="flex items-center gap-2">
        <FileText size={18} className="text-sky-600" />
        <h2 className="text-lg font-semibold text-slate-900">Exam Results</h2>
      </div>
      {renderTable(exams)}
    </div>
  );
}
