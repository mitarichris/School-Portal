import { useState, useEffect, Fragment } from 'react';
import api from '../../api/client';
import { GraduationCap } from 'lucide-react';
import type { Discipline, Student } from '../../types';
import { groupStudentsByLevelTrade } from '../../utils/groupStudents';
import PageHeader from '../../components/common/PageHeader';

const DISCIPLINE_TOTAL = 40;

export default function Students() {
  const [records, setRecords] = useState<Discipline[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedClass, setSelectedClass] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [dRes, sRes] = await Promise.all([
          api.get('/discipline'),
          api.get('/students'),
        ]);
        if (!cancelled) {
          setRecords(dRes.data.records || []);
          setStudents(sRes.data.students || []);
        }
      } catch {
        if (!cancelled) setError('Failed to load students');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (loading) return <div className="p-6 text-slate-500">Loading students...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const nameOf = (s: Student) => {
    if (s.userId && typeof s.userId === 'object') return `${s.userId.firstName} ${s.userId.lastName}`.trim() || s.id;
    return s.id;
  };

  const tradeOf = (s: Student) => {
    if (s.departmentId && typeof s.departmentId === 'object') return s.departmentId.name;
    return s.department?.name || '-';
  };

  const deductedFor = (studentId: string) =>
    records
      .filter((r) => (typeof r.studentId === 'object' ? r.studentId.id : r.studentId) === studentId)
      .reduce((sum, r) => sum + (r.marksDeducted || 0), 0);

  const groups = groupStudentsByLevelTrade(students).map((g) => ({
    ...g,
    students: [...g.students].sort((a, b) => deductedFor(b.id) - deductedFor(a.id)),
  }));
  const selectedKey = selectedClass || (groups[0] ? `${groups[0].level}::${groups[0].trade}` : 'all');
  let visibleGroups = selectedKey === 'all'
    ? groups
    : groups.filter((g) => `${g.level}::${g.trade}` === selectedKey);
  if (visibleGroups.length === 0) visibleGroups = groups.slice(0, 1);

  const remainingBadge = (remaining: number) => {
    if (remaining <= DISCIPLINE_TOTAL * 0.25) {
      return <span className="inline-flex items-center text-xs font-medium text-red-700 bg-red-50 px-2.5 py-1 rounded-full">LOW</span>;
    }
    if (remaining <= DISCIPLINE_TOTAL * 0.5) {
      return <span className="inline-flex items-center text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">MEDIUM</span>;
    }
    return <span className="inline-flex items-center text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">GOOD</span>;
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={GraduationCap} title="Students" subtitle="Review student records" />

      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="class-select" className="text-sm font-medium text-slate-600">Class:</label>
        <select id="class-select" value={selectedKey}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="w-full sm:w-auto border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
          <option value="all">All Classes ({students.length})</option>
          {groups.map((g) => (
            <option key={`${g.level}::${g.trade}`} value={`${g.level}::${g.trade}`}>
              {g.level} {g.trade} Students ({g.students.length})
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Student</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Level</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Trade</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Incidents</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Marks Deducted</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Remaining</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleGroups.map((group) => (
                <Fragment key={`${group.level}::${group.trade}`}>
                  <tr className="bg-slate-100">
                    <td colSpan={7} className="px-4 py-2.5 text-sm font-semibold text-slate-700">
                      {group.level} {group.trade} Students ({group.students.length})
                    </td>
                  </tr>
                  {group.students.map((s) => {
                    const deducted = deductedFor(s.id);
                    const remaining = Math.max(0, DISCIPLINE_TOTAL - deducted);
                    const count = records.filter((r) => (typeof r.studentId === 'object' ? r.studentId.id : r.studentId) === s.id).length;
                    return (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="p-4 text-sm font-medium text-slate-900">{nameOf(s)}</td>
                        <td className="p-4 text-sm text-slate-600">{s.level || '-'}</td>
                        <td className="p-4 text-sm text-slate-600">{tradeOf(s)}</td>
                        <td className="p-4 text-sm text-slate-600">{count}</td>
                        <td className="p-4 text-sm text-red-600">-{deducted}</td>
                        <td className="p-4 text-sm font-medium text-slate-900">{remaining} / {DISCIPLINE_TOTAL}</td>
                        <td className="p-4">{remainingBadge(remaining)}</td>
                      </tr>
                    );
                  })}
                </Fragment>
              ))}
              {students.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-sm text-slate-500">No students found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
