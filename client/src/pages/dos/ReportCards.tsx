import { useState, useEffect, Fragment } from 'react';
import api from '../../api/client';
import { BarChart3, ChevronDown, ChevronRight, GraduationCap, FileText, Search } from 'lucide-react';
import type { Student, Mark } from '../../types';
import { competencyMeta } from '../../utils/competency';
import { groupStudentsByLevelTrade, departmentOf } from '../../utils/groupStudents';
import PageHeader from '../../components/common/PageHeader';

interface ReportCardStudent extends Student {
  marks?: Mark[];
}

const TERMS = ['1', '2', '3'];

export default function ReportCards() {
  const [students, setStudents] = useState<ReportCardStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [loadingDetail, setLoadingDetail] = useState<Record<string, boolean>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/students');
        if (!cancelled) setStudents(res.data.students || []);
      } catch {
        if (!cancelled) setError('Failed to load students');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const toggle = async (id: string) => {
    const isOpen = !!expanded[id];
    const next = { ...expanded, [id]: !isOpen };
    setExpanded(next);
    if (!isOpen) {
      const existing = students.find((s) => s.id === id);
      if (existing && !existing.marks) {
        setLoadingDetail((prev) => ({ ...prev, [id]: true }));
        try {
          const res = await api.get(`/students/${id}`);
          setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, marks: res.data.student.marks || [] } : s)));
        } catch {
          setError('Failed to load report card');
        } finally {
          setLoadingDetail((prev) => ({ ...prev, [id]: false }));
        }
      }
    }
  };

  if (loading) return <div className="p-6 text-slate-500">Loading report cards...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const nameOf = (s: Student) => {
    if (s.userId && typeof s.userId === 'object') return `${s.userId.firstName} ${s.userId.lastName}`.trim() || s.id;
    return s.id;
  };

  const tradeOf = (s: Student) => {
    if (s.departmentId && typeof s.departmentId === 'object') return s.departmentId.name;
    return s.department?.name || '-';
  };

  const classKeyOf = (s: Student) => {
    const level = s.level || 'Unassigned';
    const dept = departmentOf(s);
    const trade = dept?.code || dept?.name || 'Unassigned';
    return `${level}::${trade}`;
  };

  const matchesSearch = (s: Student) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return nameOf(s).toLowerCase().includes(q);
  };

  const groups = groupStudentsByLevelTrade(students);
  const visibleStudents = students.filter((s) => {
    const inClass = !selectedClass || classKeyOf(s) === selectedClass;
    return inClass && matchesSearch(s);
  });

  const courseName = (mark: Mark) => {
    if (mark.courseId && typeof mark.courseId === 'object') return mark.courseId.name;
    return '-';
  };

  const gradeBadge = (grade?: string) => {
    if (!grade) return <span className="text-slate-400">-</span>;
    const meta = competencyMeta(grade as 'NOT_YET_COMPETENT' | 'GOOD' | 'COMPETENT' | 'PENDING');
    return (
      <span className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full ${meta.classes}`}>
        {meta.label}
      </span>
    );
  };

  const renderReportCard = (s: ReportCardStudent) => {
    const marks = s.marks || [];
    if (loadingDetail[s.id]) return <p className="p-4 text-sm text-slate-500">Loading report card...</p>;
    if (marks.length === 0) return <p className="p-4 text-sm text-slate-500">No marks recorded yet</p>;

    const byCourse: { name: string; marks: Mark[] }[] = [];
    for (const m of marks) {
      const name = courseName(m);
      const found = byCourse.find((c) => c.name === name);
      if (found) found.marks.push(m);
      else byCourse.push({ name, marks: [m] });
    }

    return (
      <div className="bg-white rounded-lg border border-slate-200">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200">
          <FileText size={16} className="text-sky-600" />
          <span className="text-sm font-medium text-slate-700">Report Card</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-3 text-sm font-medium text-slate-500">Course</th>
                {TERMS.map((t) => (
                  <th key={t} className="text-left p-3 text-sm font-medium text-slate-500">Term {t}</th>
                ))}
                <th className="text-left p-3 text-sm font-medium text-slate-500">Average</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {byCourse.map((c) => {
                const pcts = c.marks.map((m) => {
                  const total = m.totalScore && m.totalScore > 0 ? m.totalScore : 100;
                  return (m.score / total) * 100;
                });
                const avgPct = pcts.length > 0 ? Math.round((pcts.reduce((a, b) => a + b, 0) / pcts.length) * 10) / 10 : 0;
                const avgGrade = avgPct > 80 ? 'COMPETENT' : avgPct >= 70 ? 'GOOD' : 'NOT_YET_COMPETENT';
                return (
                  <tr key={c.name} className="hover:bg-slate-50">
                    <td className="p-3 text-sm font-medium text-slate-900">{c.name}</td>
                    {TERMS.map((t) => {
                      const mark = c.marks.find((m) => m.term === t);
                      return (
                        <td key={t} className="p-3 text-sm text-slate-600">
                          {mark ? (
                            <span className="flex flex-col gap-0.5">
                              {mark.assignmentScore != null || mark.examScore != null ? (
                                <span className="text-xs text-slate-500">
                                  A {mark.assignmentScore ?? '-'}/50 · E {mark.examScore ?? '-'}/50
                                </span>
                              ) : null}
                              <span className="flex items-center gap-2">
                                {mark.score}{mark.totalScore ? `/${mark.totalScore}` : ''} {gradeBadge(mark.grade)}
                              </span>
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="p-3">
                      <span className="flex items-center gap-2 text-sm font-medium text-slate-900">
                        {avgPct > 0 ? `${avgPct}%` : '-'} {avgPct > 0 ? gradeBadge(avgGrade) : null}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={BarChart3} title="Report Cards" subtitle="Generate & review report cards" />

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm p-4 flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-0 sm:min-w-[220px] sm:max-w-xs">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search students by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
          />
        </div>
        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 outline-none"
        >
          <option value="">All Classes ({students.length})</option>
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
                <th className="text-left p-4 text-sm font-medium text-slate-500"></th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Student</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Level</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Trade</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleStudents.map((s) => {
                const isOpen = !!expanded[s.id];
                return (
                  <Fragment key={s.id}>
                    <tr className="hover:bg-slate-50">
                      <td className="p-4">
                        <button
                          onClick={() => toggle(s.id)}
                          className="text-slate-400 hover:text-slate-600"
                        >
                          {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                        </button>
                      </td>
                      <td className="p-4 text-sm font-medium text-slate-900">
                        <span className="flex items-center gap-2">
                          <GraduationCap size={16} className="text-sky-600" />
                          {nameOf(s)}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-slate-600">{s.level || '-'}</td>
                      <td className="p-4 text-sm text-slate-600">{tradeOf(s)}</td>
                      <td className="p-4">
                        {s.passedLevel ? (
                          <span className="inline-flex items-center text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">PROMOTED</span>
                        ) : (
                          <span className="inline-flex items-center text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">IN PROGRESS</span>
                        )}
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-slate-50/60">
                        <td colSpan={5} className="p-4">{renderReportCard(s)}</td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
              {visibleStudents.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-sm text-slate-500">No students found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
