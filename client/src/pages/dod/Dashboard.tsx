import { useState, useEffect } from 'react';
import api from '../../api/client';
import { LayoutDashboard, ClipboardList, AlertTriangle, ShieldAlert, Users, X } from 'lucide-react';
import type { Discipline } from '../../types';
import PageHeader from '../../components/common/PageHeader';
import DayOffsPanel from '../../components/common/DayOffsPanel';
import WelcomeBanner from '../../components/common/WelcomeBanner';
import PieChartCard from '../../components/common/PieChartCard';
import StatCard from '../../components/common/StatCard';

const DISCIPLINE_TOTAL = 40;

const SEVERITY_COLORS = ['#ef4444', '#f97316', '#eab308', '#0ea5e9', '#94a3b8'];

interface StudentRow {
  id: string;
  name: string;
  level: string;
  trade: string;
  incidents: number;
  deducted: number;
  remaining: number;
}

export default function Dashboard() {
  const [records, setRecords] = useState<Discipline[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState<'records' | 'risk' | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/discipline');
        if (!cancelled) setRecords(res.data.records || []);
      } catch {
        if (!cancelled) setError('Failed to load discipline data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (loading) return <div className="p-6 text-slate-500">Loading dashboard...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const byStudent = new Map<string, number>();
  const firstRecord = new Map<string, Discipline>();
  for (const r of records) {
    const s = typeof r.studentId === 'object' ? r.studentId : null;
    const id = s ? String(s.id || '') : '';
    if (!id) continue;
    byStudent.set(id, (byStudent.get(id) || 0) + (r.marksDeducted || 0));
    if (!firstRecord.has(id)) firstRecord.set(id, r);
  }
  const rowFor = (id: string): StudentRow => {
    const r = firstRecord.get(id)!;
    const s = typeof r.studentId === 'object' ? r.studentId : null;
    const deducted = byStudent.get(id) || 0;
    const name = s && typeof s.userId === 'object'
      ? `${s.userId.firstName} ${s.userId.lastName}`.trim()
      : '-';
    const trade = s?.departmentId && typeof s.departmentId === 'object'
      ? String(s.departmentId.code || s.departmentId.name || '')
      : '';
    return {
      id,
      name,
      level: String(s?.level || ''),
      trade,
      incidents: records.filter((x) => {
        const xs = typeof x.studentId === 'object' ? x.studentId : null;
        return xs ? String(xs.id || '') === id : false;
      }).length,
      deducted,
      remaining: Math.max(DISCIPLINE_TOTAL - deducted, 0),
    };
  };

  const studentsWithRecords: StudentRow[] = Array.from(byStudent.keys()).map(rowFor);
  const atRiskStudents: StudentRow[] = Array.from(byStudent.entries())
    .filter(([, deducted]) => DISCIPLINE_TOTAL - deducted <= 10)
    .map(([id]) => rowFor(id))
    .sort((a, b) => a.remaining - b.remaining);

  const atRisk = atRiskStudents.length;

  const stats = [
    { label: 'Total Incidents', value: records.length, icon: ClipboardList, to: '/dod/discipline' },
    { label: 'Students with Records', value: studentsWithRecords.length, icon: Users, onClick: () => setModal('records') },
    { label: 'Total Marks Deducted', value: records.reduce((sum, r) => sum + (r.marksDeducted || 0), 0), icon: AlertTriangle, to: '/dod/discipline' },
    { label: 'Students at Risk (≤10)', value: atRisk, icon: ShieldAlert, onClick: () => setModal('risk') },
  ];

  const severityCounts = new Map<string, number>();
  for (const r of records) {
    const severity = (r.severity || 'Unspecified').trim();
    severityCounts.set(severity, (severityCounts.get(severity) || 0) + 1);
  }
  const severityData = [...severityCounts.entries()].map(([name, value], i) => ({
    name,
    value,
    color: SEVERITY_COLORS[i % SEVERITY_COLORS.length],
  }));

  const studentName = (r: Discipline) => {
    if (r.studentId && typeof r.studentId === 'object') {
      const s = r.studentId;
      const name = typeof s.userId === 'object' ? `${s.userId.firstName} ${s.userId.lastName}` : '-';
      const level = s.level;
      const trade = s.departmentId && typeof s.departmentId === 'object'
        ? s.departmentId.name
        : (s.department?.name || '');
      if (level && trade) return `${name} (${level}) ${trade}`;
      if (level) return `${name} (${level})`;
      if (trade) return `${name} (${trade})`;
      return name;
    }
    return '-';
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={LayoutDashboard} title="Dean of Discipline Dashboard" subtitle="Discipline overview at a glance" />

      <WelcomeBanner subtitle="Stay on top of student conduct across the school." />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      <PieChartCard title="Incidents by Severity" data={severityData} loading={loading} />

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">Recent Incidents</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Student</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Incident</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Severity</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Marks Deducted</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {records.slice(0, 10).map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">{studentName(r)}</td>
                  <td className="p-4 text-sm text-slate-600">{r.incident}</td>
                  <td className="p-4 text-sm text-slate-600">{r.severity || '-'}</td>
                  <td className="p-4">
                    <span className="inline-flex items-center text-xs font-medium text-red-700 bg-red-50 px-2.5 py-1 rounded-full">
                      -{r.marksDeducted || 0}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-slate-600">{new Date(r.date).toLocaleDateString()}</td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-sm text-slate-500">No incidents recorded</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <DayOffsPanel />

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setModal(null)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                {modal === 'records' ? 'Students with Discipline Records' : 'Students at Risk (≤10 remaining)'}
              </h2>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <div className="overflow-auto">
              {modal === 'risk' && atRiskStudents.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">No students &lt;=10</p>
              ) : (
                <table className="w-full">
                  <thead className="bg-slate-50 sticky top-0">
                    <tr>
                      <th className="text-left p-3 text-sm font-medium text-slate-500">Student</th>
                      <th className="text-left p-3 text-sm font-medium text-slate-500">Class</th>
                      {modal === 'records' ? (
                        <>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Incidents</th>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Marks Deducted</th>
                        </>
                      ) : (
                        <>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Marks Deducted</th>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Remaining</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(modal === 'records' ? studentsWithRecords : atRiskStudents).map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="p-3 text-sm font-medium text-slate-900">{s.name}</td>
                        <td className="p-3 text-sm text-slate-600">{[s.level, s.trade].filter(Boolean).join(' ') || '-'}</td>
                        {modal === 'records' ? (
                          <>
                            <td className="p-3 text-sm text-slate-600">{s.incidents}</td>
                            <td className="p-3 text-sm text-red-600">-{s.deducted}</td>
                          </>
                        ) : (
                          <>
                            <td className="p-3 text-sm text-red-600">-{s.deducted}</td>
                            <td className={`p-3 text-sm font-semibold ${s.remaining <= 5 ? 'text-red-600' : 'text-amber-600'}`}>{s.remaining}/40</td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
