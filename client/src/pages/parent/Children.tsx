import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { useAuth } from '../../context/useAuth';
import { Users, GraduationCap, ChevronDown, ChevronRight, BarChart3, CalendarCheck, AlertTriangle, FileText, CalendarDays } from 'lucide-react';
import type { Mark, Attendance, Discipline, DisciplineSummary, StudentResult } from '../../types';
import { competencyMeta } from '../../utils/competency';

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

interface ExpandedData {
  [childId: string]: {
    results: StudentResult[];
    marks: Mark[];
    attendance: Attendance[];
    discipline: Discipline[];
    disciplineSummary?: DisciplineSummary;
  };
}

export default function Children() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const children = user?.parent?.children || [];
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [data, setData] = useState<ExpandedData>({});
  const [activeTab, setActiveTab] = useState<Record<string, 'results' | 'marks' | 'attendance' | 'discipline'>>({});
  const [attendanceDate, setAttendanceDate] = useState<Record<string, string>>({});
  const autoExpandedRef = useRef(false);

  const dateMatches = (recordDate: string, selected: string) => {
    const d = new Date(recordDate);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` === selected;
  };

  const toggleExpand = async (childId: string) => {
    if (expanded[childId]) {
      setExpanded((prev) => ({ ...prev, [childId]: false }));
      return;
    }

    setExpanded((prev) => ({ ...prev, [childId]: true }));

    if (!data[childId]) {
      try {
        const [resultsRes, marksRes, attendRes, discRes] = await Promise.all([
          api.get(`/students/${childId}/results`),
          api.get(`/marks/student/${childId}`),
          api.get(`/attendance/student/${childId}`),
          api.get(`/discipline/student/${childId}`),
        ]);

        setData((prev) => ({
          ...prev,
          [childId]: {
            results: resultsRes.data.results || [],
            marks: marksRes.data.marks || [],
            attendance: attendRes.data.records || [],
            discipline: discRes.data.records || [],
            disciplineSummary: discRes.data,
          },
        }));
      } catch {
        setData((prev) => ({
          ...prev,
          [childId]: { results: [], marks: [], attendance: [], discipline: [] },
        }));
      }
    }
  };

  useEffect(() => {
    const childId = searchParams.get('child');
    const kids = user?.parent?.children || [];
    if (!childId || autoExpandedRef.current) return;
    if (!kids.some((c) => c.id === childId)) return;
    autoExpandedRef.current = true;
    let cancelled = false;
    (async () => {
      try {
        const [resultsRes, marksRes, attendRes, discRes] = await Promise.all([
          api.get(`/students/${childId}/results`),
          api.get(`/marks/student/${childId}`),
          api.get(`/attendance/student/${childId}`),
          api.get(`/discipline/student/${childId}`),
        ]);
        if (cancelled) return;
        setData((prev) => ({
          ...prev,
          [childId]: {
            results: resultsRes.data.results || [],
            marks: marksRes.data.marks || [],
            attendance: attendRes.data.records || [],
            discipline: discRes.data.records || [],
            disciplineSummary: discRes.data,
          },
        }));
      } catch {
        if (cancelled) return;
        setData((prev) => ({
          ...prev,
          [childId]: { results: [], marks: [], attendance: [], discipline: [] },
        }));
      }
      setExpanded((prev) => ({ ...prev, [childId]: prev[childId] !== false }));
    })();
    return () => { cancelled = true; };
  }, [searchParams, user]);

  const statusBadge = (status: string) => {
    switch (status) {
      case 'PRESENT':
        return <span className="inline-flex items-center text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">PRESENT</span>;
      case 'ABSENT':
        return <span className="inline-flex items-center text-xs font-medium text-red-700 bg-red-50 px-2.5 py-1 rounded-full">ABSENT</span>;
      case 'LATE':
        return <span className="inline-flex items-center text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">LATE</span>;
      default:
        return <span className="inline-flex items-center text-xs font-medium text-slate-700 bg-slate-50 px-2.5 py-1 rounded-full">{status}</span>;
    }
  };

  if (children.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader icon={Users} title="My Children" subtitle="View your children's academic progress" />
        <div className="bg-white rounded-xl shadow-sm p-8 text-center">
          <GraduationCap size={48} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500">No children linked to your account.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader icon={Users} title="My Children" subtitle="View your children's academic progress" />

      {children.map((child) => (
        <div key={child.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
          <button
            onClick={() => toggleExpand(child.id)}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-sky-100 rounded-full flex items-center justify-center">
                <GraduationCap size={20} className="text-sky-600" />
              </div>
              <div className="text-left">
                <h3 className="font-semibold text-slate-900">
                  {child.userId && typeof child.userId === 'object' ? `${child.userId.firstName} ${child.userId.lastName}` : '-'}
                </h3>
                <p className="text-sm text-slate-500">
                  {child.level || 'No level assigned'}
                  {child.departmentId && typeof child.departmentId === 'object' && child.departmentId.name
                    ? ` - ${child.departmentId.name}`
                    : ''}
                </p>
              </div>
            </div>
            {expanded[child.id] ? (
              <ChevronDown size={20} className="text-slate-400" />
            ) : (
              <ChevronRight size={20} className="text-slate-400" />
            )}
          </button>

          {expanded[child.id] && (
            <div className="border-t border-slate-200">
              <div className="flex overflow-x-auto border-b border-slate-200">
                {(['results', 'marks', 'attendance', 'discipline'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab((prev) => ({ ...prev, [child.id]: tab }))}
                    className={`flex items-center gap-2 px-4 sm:px-6 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
                      (activeTab[child.id] || 'results') === tab
                        ? 'text-sky-600 border-b-2 border-sky-600'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {tab === 'results' && <FileText size={16} />}
                    {tab === 'marks' && <BarChart3 size={16} />}
                    {tab === 'attendance' && <CalendarCheck size={16} />}
                    {tab === 'discipline' && <AlertTriangle size={16} />}
                    <span className="capitalize">{tab}</span>
                  </button>
                ))}
              </div>

              <div className="p-4">
                {!data[child.id] ? (
                  <p className="text-sm text-slate-500">Loading...</p>
                ) : (
                  <>
                    {(activeTab[child.id] || 'results') === 'results' && (
                      <div className="overflow-x-auto max-h-72 overflow-y-auto">
                        <table className="w-full">
                          <thead className="bg-slate-50 sticky top-0">
                            <tr>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Type</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Title</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Course</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Score</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Result</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Feedback</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Submitted</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {data[child.id].results.map((r) => (
                              <tr key={`${r.type}-${r.id}`} className="hover:bg-slate-50">
                                <td className="p-3 text-sm text-slate-600">{r.type === 'ASSIGNMENT' ? 'Assignment' : 'Exam'}</td>
                                <td className="p-3 text-sm font-medium text-slate-900">{r.title}</td>
                                <td className="p-3 text-sm text-slate-600">{r.courseName || '-'}</td>
                                <td className="p-3 text-sm text-slate-600">
                                  {r.score != null ? `${r.score}${r.maxScore ? `/${r.maxScore}` : ''}` : '-'}
                                </td>
                                <td className="p-3">
                                  <span className={`inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full ${competencyMeta(r.status).classes}`}>
                                    {competencyMeta(r.status).label}
                                  </span>
                                </td>
                                <td className="p-3 text-sm text-slate-600">{r.feedback || '-'}</td>
                                <td className="p-3 text-sm text-slate-600">
                                  {r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : '-'}
                                </td>
                              </tr>
                            ))}
                            {data[child.id].results.length === 0 && (
                              <tr>
                                <td colSpan={7} className="p-3 text-center text-sm text-slate-500">No results yet</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {(activeTab[child.id] || 'results') === 'marks' && (
                      <div className="overflow-x-auto max-h-72 overflow-y-auto">
                        <table className="w-full">
                          <thead className="bg-slate-50 sticky top-0">
                            <tr>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Course</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Score</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Total</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Grade</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Term</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Remarks</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {data[child.id].marks.map((m: Mark) => (
                              <tr key={m.id} className="hover:bg-slate-50">
                                <td className="p-3 text-sm font-medium text-slate-900">
                                  {m.courseId && typeof m.courseId === 'object'
                                    ? m.courseId.name
                                    : m.course && typeof m.course === 'object'
                                    ? m.course.name
                                    : '-'}
                                </td>
                                <td className="p-3 text-sm text-slate-600">
                                  {m.score}
                                  {m.assignmentScore != null || m.examScore != null ? (
                                    <span className="block text-xs text-slate-400">
                                      A {m.assignmentScore ?? '-'}/50 · E {m.examScore ?? '-'}/50
                                    </span>
                                  ) : null}
                                </td>
                                <td className="p-3 text-sm text-slate-600">{m.totalScore ?? 100}</td>
                                <td className="p-3">
                                  {m.grade ? (
                                    <span className={`inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full ${competencyMeta(m.grade as StudentResult['status']).classes}`}>
                                      {competencyMeta(m.grade as StudentResult['status']).label}
                                    </span>
                                  ) : '-'}
                                </td>
                                <td className="p-3 text-sm text-slate-600">{m.term || '-'}</td>
                                <td className="p-3 text-sm text-slate-600">{m.remarks || '-'}</td>
                              </tr>
                            ))}
                            {data[child.id].marks.length === 0 && (
                              <tr>
                                <td colSpan={6} className="p-3 text-center text-sm text-slate-500">No marks found</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {(activeTab[child.id] || 'results') === 'attendance' && (
                      <div>
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                          <p className="text-sm text-slate-500">
                            Pick a date to check this child's attendance for that day.
                          </p>
                          <div className="relative shrink-0">
                            <CalendarDays size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            <input
                              type="date"
                              value={attendanceDate[child.id] || todayStr()}
                              onChange={(e) =>
                                setAttendanceDate((prev) => ({ ...prev, [child.id]: e.target.value || todayStr() }))
                              }
                              className="pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
                            />
                          </div>
                        </div>
                        {(() => {
                          const selected = attendanceDate[child.id] || todayStr();
                          const dayRecords = data[child.id].attendance.filter((a) => dateMatches(a.date, selected));
                          const label = new Date(`${selected}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
                          if (dayRecords.length === 0) {
                            return (
                              <div className="flex items-center gap-2 p-4 bg-amber-50 rounded-lg text-amber-700 text-sm">
                                <CalendarCheck size={18} className="text-amber-500" />
                                No attendance recorded for {label}.
                              </div>
                            );
                          }
                          return (
                            <div className="space-y-3">
                              <div className="flex flex-wrap gap-2">
                                <span className="bg-emerald-50 text-emerald-700 rounded-lg px-3 py-1.5 text-xs font-medium">
                                  Present: {dayRecords.filter((a) => a.status === 'PRESENT').length}
                                </span>
                                <span className="bg-red-50 text-red-700 rounded-lg px-3 py-1.5 text-xs font-medium">
                                  Absent: {dayRecords.filter((a) => a.status === 'ABSENT').length}
                                </span>
                                <span className="bg-amber-50 text-amber-700 rounded-lg px-3 py-1.5 text-xs font-medium">
                                  Late: {dayRecords.filter((a) => a.status === 'LATE').length}
                                </span>
                              </div>
                              <div className="overflow-x-auto">
                                <table className="w-full">
                                  <thead className="bg-slate-50">
                                    <tr>
                                      <th className="text-left p-3 text-sm font-medium text-slate-500">Date</th>
                                      <th className="text-left p-3 text-sm font-medium text-slate-500">Course</th>
                                      <th className="text-left p-3 text-sm font-medium text-slate-500">Status</th>
                                      <th className="text-left p-3 text-sm font-medium text-slate-500">Remarks</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-200">
                                    {dayRecords.map((a: Attendance) => (
                                      <tr key={a.id} className="hover:bg-slate-50">
                                        <td className="p-3 text-sm text-slate-900">{new Date(a.date).toLocaleDateString()}</td>
                                        <td className="p-3 text-sm text-slate-600">
                                          {a.courseId && typeof a.courseId === 'object'
                                            ? a.courseId.name
                                            : a.course && typeof a.course === 'object'
                                            ? a.course.name
                                            : '-'}
                                        </td>
                                        <td className="p-3">{statusBadge(a.status)}</td>
                                        <td className="p-3 text-sm text-slate-600">{a.remarks || '-'}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          );
                        })()}
                        {data[child.id].attendance.length > 0 && (
                          <details className="mt-4 group">
                            <summary className="cursor-pointer select-none text-sm font-medium text-sky-600 hover:text-sky-800">
                              Show full attendance history ({data[child.id].attendance.length})
                            </summary>
                            <div className="overflow-x-auto max-h-64 overflow-y-auto mt-3">
                              <table className="w-full">
                                <thead className="bg-slate-50 sticky top-0">
                                  <tr>
                                    <th className="text-left p-3 text-sm font-medium text-slate-500">Date</th>
                                    <th className="text-left p-3 text-sm font-medium text-slate-500">Course</th>
                                    <th className="text-left p-3 text-sm font-medium text-slate-500">Status</th>
                                    <th className="text-left p-3 text-sm font-medium text-slate-500">Remarks</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                  {data[child.id].attendance.map((a: Attendance) => (
                                    <tr key={a.id} className="hover:bg-slate-50">
                                      <td className="p-3 text-sm text-slate-900">{new Date(a.date).toLocaleDateString()}</td>
                                      <td className="p-3 text-sm text-slate-600">
                                        {a.courseId && typeof a.courseId === 'object'
                                          ? a.courseId.name
                                          : a.course && typeof a.course === 'object'
                                          ? a.course.name
                                          : '-'}
                                      </td>
                                      <td className="p-3">{statusBadge(a.status)}</td>
                                      <td className="p-3 text-sm text-slate-600">{a.remarks || '-'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </details>
                        )}
                      </div>
                    )}

                    {(activeTab[child.id] || 'results') === 'discipline' && (
                      <div className="overflow-x-auto">
                        <div className="mb-4 flex flex-wrap gap-3">
                          <div className="bg-sky-50 text-sky-700 rounded-lg px-4 py-2 text-sm font-medium">
                            Total: {data[child.id].disciplineSummary?.totalDeducted ?? 0} / 40 marks deducted
                          </div>
                          <div className="bg-emerald-50 text-emerald-700 rounded-lg px-4 py-2 text-sm font-medium">
                            Remaining: {data[child.id].disciplineSummary?.remaining ?? 40} marks
                          </div>
                        </div>
                        <div className="max-h-72 overflow-y-auto">
                        <table className="w-full">
                          <thead className="bg-slate-50 sticky top-0">
                            <tr>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Date</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Incident</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Marks Removed</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Severity</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Action</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Description</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {data[child.id].discipline.map((d: Discipline) => (
                              <tr key={d.id} className="hover:bg-slate-50">
                                <td className="p-3 text-sm text-slate-900">{new Date(d.date).toLocaleDateString()}</td>
                                <td className="p-3 text-sm font-medium text-slate-900">{d.incident}</td>
                                <td className="p-3 text-sm font-medium text-rose-600">{d.marksDeducted ?? 0}</td>
                                <td className="p-3">
                                  <span className={`inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full ${
                                    d.severity === 'HIGH' || d.severity === 'SEVERE'
                                      ? 'bg-red-50 text-red-700'
                                      : d.severity === 'MEDIUM' || d.severity === 'MODERATE'
                                      ? 'bg-amber-50 text-amber-700'
                                      : 'bg-slate-50 text-slate-700'
                                  }`}>
                                    {d.severity || '-'}
                                  </span>
                                </td>
                                <td className="p-3 text-sm text-slate-600">{d.action || '-'}</td>
                                <td className="p-3 text-sm text-slate-600">{d.description || '-'}</td>
                              </tr>
                            ))}
                            {data[child.id].discipline.length === 0 && (
                              <tr>
                                <td colSpan={6} className="p-3 text-center text-sm text-slate-500">No discipline records</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
