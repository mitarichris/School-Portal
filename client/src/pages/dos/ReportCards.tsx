import { useState, useEffect, Fragment } from 'react';
import api from '../../api/client';
import { BarChart3, ChevronDown, ChevronRight, GraduationCap, FileText, Search, Filter } from 'lucide-react';
import type { Student, Mark } from '../../types';
import { competencyMeta } from '../../utils/competency';
import { groupStudentsByLevelTrade, departmentOf } from '../../utils/groupStudents';
import PageHeader from '../../components/common/PageHeader';
import { useLanguage } from '../../context/LanguageContext';

interface ReportCardStudent extends Student {
  marks?: Mark[];
}

const TERMS = ['Term 1', 'Term 2', 'Term 3'];

export default function ReportCards() {
  const { t } = useLanguage();
  const [students, setStudents] = useState<ReportCardStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [loadingDetail, setLoadingDetail] = useState<Record<string, boolean>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [promotedOnly, setPromotedOnly] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/students');
        if (!cancelled) setStudents(res.data.students || []);
      } catch {
        if (!cancelled) setError(t('reportCards.failedToLoad'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [t]);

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
          setError(t('reportCards.failedToLoadReport'));
        } finally {
          setLoadingDetail((prev) => ({ ...prev, [id]: false }));
        }
      }
    }
  };

  if (loading) return <div className="p-6 text-slate-500">{t('reportCards.loadingStudents')}</div>;
  if (error && !students.length) return <div className="p-6 text-red-600">{error}</div>;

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
    const inPromoted = !promotedOnly || s.passedLevel;
    return inClass && inPromoted && matchesSearch(s);
  });

  const promotedCount = students.filter((s) => s.passedLevel).length;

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
    if (loadingDetail[s.id]) return <p className="p-4 text-sm text-slate-500">{t('reportCards.loadingReport')}</p>;
    if (marks.length === 0) return <p className="p-4 text-sm text-slate-500">{t('reportCards.noMarks')}</p>;

    const byCourse: { name: string; marks: Mark[] }[] = [];
    for (const m of marks) {
      const name = courseName(m);
      const found = byCourse.find((c) => c.name === name);
      if (found) found.marks.push(m);
      else byCourse.push({ name, marks: [m] });
    }

    const overallAvg = byCourse.reduce((acc, c) => {
      const pcts = c.marks.map((m) => {
        const total = m.totalScore && m.totalScore > 0 ? m.totalScore : 100;
        return (m.score / total) * 100;
      });
      return acc + (pcts.length > 0 ? pcts.reduce((a, b) => a + b, 0) / pcts.length : 0);
    }, 0) / (byCourse.length || 1);

    return (
      <div className="bg-white rounded-lg border border-slate-200">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200">
          <FileText size={16} className="text-sky-600" />
          <span className="text-sm font-medium text-slate-700">{t('reportCards.reportCard')}</span>
          <span className="ml-auto text-xs text-slate-500">
            {nameOf(s)} &mdash; {s.level || ''} {tradeOf(s)}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-3 text-sm font-medium text-slate-500">{t('reportCards.course')}</th>
                {TERMS.map((term) => (
                  <th key={term} colSpan={4} className="text-center p-3 text-sm font-medium text-slate-500 border-l border-slate-200">
                    {t('reportCards.term')} {term}
                  </th>
                ))}
                <th className="text-center p-3 text-sm font-medium text-slate-500 border-l border-slate-200">{t('reportCards.average')}</th>
              </tr>
              <tr className="bg-slate-100/80">
                <th className="p-2"></th>
                {TERMS.map((term) => (
                  <Fragment key={term}>
                    <th className="p-1.5 text-[11px] font-medium text-slate-400 text-center border-l border-slate-200">{t('reportCards.assignment')}</th>
                    <th className="p-1.5 text-[11px] font-medium text-slate-400 text-center">{t('reportCards.exam')}</th>
                    <th className="p-1.5 text-[11px] font-medium text-slate-400 text-center">{t('reportCards.total')}</th>
                    <th className="p-1.5 text-[11px] font-medium text-slate-400 text-center">{t('common.status')}</th>
                  </Fragment>
                ))}
                <th className="p-1.5 border-l border-slate-200"></th>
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
                    {TERMS.map((term) => {
                      const mark = c.marks.find((m) => m.term === term);
                      const total = mark ? (mark.totalScore && mark.totalScore > 0 ? mark.totalScore : 100) : 0;
                      const pct = mark && total > 0 ? Math.round((mark.score / total) * 100) : 0;
                      return (
                        <Fragment key={term}>
                          <td className="p-2 text-sm text-center border-l border-slate-100">
                            {mark?.assignmentScore != null ? (
                              <span className="font-medium text-slate-700">{mark.assignmentScore}<span className="text-slate-400">/50</span></span>
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </td>
                          <td className="p-2 text-sm text-center">
                            {mark?.examScore != null ? (
                              <span className="font-medium text-slate-700">{mark.examScore}<span className="text-slate-400">/50</span></span>
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </td>
                          <td className="p-2 text-sm text-center font-semibold text-slate-900">
                            {mark ? `${mark.score}/${total}` : <span className="text-slate-300 font-normal">-</span>}
                          </td>
                          <td className="p-2 text-center">
                            {mark ? gradeBadge(mark.grade) : <span className="text-slate-300">-</span>}
                          </td>
                        </Fragment>
                      );
                    })}
                    <td className="p-3 text-center border-l border-slate-200">
                      <span className="flex items-center justify-center gap-1.5 text-sm font-bold text-slate-900">
                        {avgPct > 0 ? `${avgPct}%` : '-'} {avgPct > 0 ? gradeBadge(avgGrade) : null}
                      </span>
                    </td>
                  </tr>
                );
              })}
              <tr className="bg-slate-50 font-medium">
                <td colSpan={TERMS.length * 4 + 1} className="p-3 text-sm text-slate-700 text-right">{t('reportCards.average')}</td>
                <td className="p-3 text-center">
                  <span className="flex items-center justify-center gap-1.5 text-sm font-bold text-slate-900">
                    {overallAvg > 0 ? `${overallAvg.toFixed(1)}%` : '-'} {overallAvg > 0 ? gradeBadge(overallAvg > 80 ? 'COMPETENT' : overallAvg >= 70 ? 'GOOD' : 'NOT_YET_COMPETENT') : null}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader icon={BarChart3} title={t('reportCards.title')} subtitle={t('reportCards.subtitle')} />

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm p-3 sm:p-4 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
        <div className="relative flex-1 min-w-0">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={t('students.searchPlaceholder')}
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
          <option value="">{t('students.allClasses')} ({students.length})</option>
          {groups.map((g) => (
            <option key={`${g.level}::${g.trade}`} value={`${g.level}::${g.trade}`}>
              {g.level} {g.trade} ({g.students.length})
            </option>
          ))}
        </select>
        <button
          onClick={() => setPromotedOnly((p) => !p)}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            promotedOnly
              ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
              : 'bg-slate-100 text-slate-600 border border-slate-300'
          }`}
        >
          <Filter size={14} />
          {promotedOnly ? t('reportCards.showPromoted') : t('reportCards.showAll')}
          <span className="text-xs opacity-75">({promotedOnly ? promotedCount : students.length})</span>
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500 w-10"></th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500">{t('reportCards.student')}</th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500 hidden sm:table-cell">{t('students.level')}</th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500 hidden md:table-cell">{t('students.trade')}</th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500">{t('common.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleStudents.map((s) => {
                const isOpen = !!expanded[s.id];
                return (
                  <Fragment key={s.id}>
                    <tr className="hover:bg-slate-50">
                      <td className="p-3 sm:p-4">
                        <button
                          onClick={() => toggle(s.id)}
                          className="text-slate-400 hover:text-slate-600"
                        >
                          {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                        </button>
                      </td>
                      <td className="p-3 sm:p-4 text-sm font-medium text-slate-900">
                        <span className="flex items-center gap-2">
                          <GraduationCap size={16} className="text-sky-600 shrink-0" />
                          <span className="truncate">{nameOf(s)}</span>
                        </span>
                        <span className="sm:hidden text-xs text-slate-500 ml-6 block">{s.level || '-'} &middot; {tradeOf(s)}</span>
                      </td>
                      <td className="p-3 sm:p-4 text-sm text-slate-600 hidden sm:table-cell">{s.level || '-'}</td>
                      <td className="p-3 sm:p-4 text-sm text-slate-600 hidden md:table-cell">{tradeOf(s)}</td>
                      <td className="p-3 sm:p-4">
                        {s.passedLevel ? (
                          <span className="inline-flex items-center text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">{t('students.promoted')}</span>
                        ) : (
                          <span className="inline-flex items-center text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">{t('students.inProgress')}</span>
                        )}
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-slate-50/60">
                        <td colSpan={5} className="p-3 sm:p-4">{renderReportCard(s)}</td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
              {visibleStudents.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-sm text-slate-500">{t('reportCards.noStudents')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
