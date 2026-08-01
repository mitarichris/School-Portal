import { useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { Users, GraduationCap, ChevronDown, ChevronRight, BarChart3, CalendarCheck, AlertTriangle } from 'lucide-react';
import type { Mark, Attendance, Discipline } from '../../types';

interface ExpandedData {
  [childId: string]: {
    marks: Mark[];
    attendance: Attendance[];
    discipline: Discipline[];
  };
}

export default function Children() {
  const { user } = useAuth();
  const children = user?.parent?.children || [];
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [data, setData] = useState<ExpandedData>({});
  const [activeTab, setActiveTab] = useState<Record<string, 'marks' | 'attendance' | 'discipline'>>({});

  const toggleExpand = async (childId: string) => {
    if (expanded[childId]) {
      setExpanded((prev) => ({ ...prev, [childId]: false }));
      return;
    }

    setExpanded((prev) => ({ ...prev, [childId]: true }));

    if (!data[childId]) {
      try {
        const [marksRes, attendRes, discRes] = await Promise.all([
          api.get(`/marks/student/${childId}`),
          api.get(`/attendance/student/${childId}`),
          api.get('/discipline'),
        ]);

        setData((prev) => ({
          ...prev,
          [childId]: {
            marks: marksRes.data.marks || [],
            attendance: attendRes.data.records || [],
            discipline: (discRes.data.records || []).filter(
              (d: Discipline) => d.studentId === childId
            ),
          },
        }));
      } catch {
        setData((prev) => ({
          ...prev,
          [childId]: { marks: [], attendance: [], discipline: [] },
        }));
      }
    }
  };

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
        <div className="flex items-center gap-3">
          <Users className="text-indigo-600" size={28} />
          <h1 className="text-2xl font-bold text-slate-900">My Children</h1>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-8 text-center">
          <GraduationCap size={48} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500">No children linked to your account.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Users className="text-indigo-600" size={28} />
        <h1 className="text-2xl font-bold text-slate-900">My Children</h1>
      </div>

      {children.map((child) => (
        <div key={child.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
          <button
            onClick={() => toggleExpand(child.id)}
            className="w-full flex items-center justify-between p-6 hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                <GraduationCap size={20} className="text-indigo-600" />
              </div>
              <div className="text-left">
                <h3 className="font-semibold text-slate-900">
                  {child.userId && typeof child.userId === 'object' ? `${child.userId.firstName} ${child.userId.lastName}` : '-'}
                </h3>
                <p className="text-sm text-slate-500">{child.class?.name || 'No class assigned'}</p>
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
              <div className="flex border-b border-slate-200">
                {(['marks', 'attendance', 'discipline'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab((prev) => ({ ...prev, [child.id]: tab }))}
                    className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-colors ${
                      (activeTab[child.id] || 'marks') === tab
                        ? 'text-indigo-600 border-b-2 border-indigo-600'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {tab === 'marks' && <BarChart3 size={16} />}
                    {tab === 'attendance' && <CalendarCheck size={16} />}
                    {tab === 'discipline' && <AlertTriangle size={16} />}
                    <span className="capitalize">{tab}</span>
                  </button>
                ))}
              </div>

              <div className="p-6">
                {!data[child.id] ? (
                  <p className="text-sm text-slate-500">Loading...</p>
                ) : (
                  <>
                    {(activeTab[child.id] || 'marks') === 'marks' && (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-slate-50">
                            <tr>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Subject</th>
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
                                <td className="p-3 text-sm font-medium text-slate-900">{m.subject?.name || `Subject #${m.subjectId}`}</td>
                                <td className="p-3 text-sm text-slate-600">{m.score}</td>
                                <td className="p-3 text-sm text-slate-600">{m.totalScore ?? 100}</td>
                                <td className="p-3 text-sm text-slate-600">{m.grade || '-'}</td>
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

                    {(activeTab[child.id] || 'marks') === 'attendance' && (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-slate-50">
                            <tr>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Date</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Status</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Remarks</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {data[child.id].attendance.map((a: Attendance) => (
                              <tr key={a.id} className="hover:bg-slate-50">
                                <td className="p-3 text-sm text-slate-900">{new Date(a.date).toLocaleDateString()}</td>
                                <td className="p-3">{statusBadge(a.status)}</td>
                                <td className="p-3 text-sm text-slate-600">{a.remarks || '-'}</td>
                              </tr>
                            ))}
                            {data[child.id].attendance.length === 0 && (
                              <tr>
                                <td colSpan={3} className="p-3 text-center text-sm text-slate-500">No attendance records</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {(activeTab[child.id] || 'marks') === 'discipline' && (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-slate-50">
                            <tr>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Date</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Incident</th>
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
                                <td colSpan={5} className="p-3 text-center text-sm text-slate-500">No discipline records</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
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
