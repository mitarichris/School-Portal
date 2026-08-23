import { useState, useEffect } from 'react';
import api from '../../api/client';
import PageHeader from '../../components/common/PageHeader';
import { useAuth } from '../../context/useAuth';
import { CalendarCheck, CalendarX, Calendar, AlertCircle, X } from 'lucide-react';
import type { Attendance } from '../../types';

export default function AttendancePage() {
  const { user } = useAuth();
  const [records, setRecords] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterDate, setFilterDate] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const studentId = user?.student?.id;
        if (!studentId) return;

        const res = await api.get(`/attendance/student/${studentId}`);
        setRecords(res.data.records || []);
      } catch {
        setError('Failed to load attendance');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  if (loading) return <div className="p-6 text-slate-500">Loading attendance...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const total = records.length;
  const present = records.filter((r) => r.status === 'PRESENT').length;
  const absent = records.filter((r) => r.status === 'ABSENT').length;
  const late = records.filter((r) => r.status === 'LATE').length;

  const dateMatches = (recordDate: string | undefined, selected: string) => {
    if (!recordDate) return false;
    const d = new Date(recordDate);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` === selected;
  };

  const filteredRecords = filterDate ? records.filter((r) => dateMatches(r.date, filterDate)) : records;

  const summaryCards = [
    { label: 'Total Days', value: total, icon: Calendar },
    { label: 'Present', value: present, icon: CalendarCheck },
    { label: 'Absent', value: absent, icon: CalendarX },
    { label: 'Late', value: late, icon: AlertCircle },
  ];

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

  return (
    <div className="space-y-6">
      <PageHeader
        icon={CalendarCheck}
        title="Attendance"
        subtitle="Your attendance record"
        actions={
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              aria-label="Filter by date"
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            {filterDate && (
              <button
                type="button"
                onClick={() => setFilterDate('')}
                className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
              >
                <X size={14} /> Clear
              </button>
            )}
          </div>
        }
      />

      {filterDate && (
        filteredRecords.length > 0 ? (
          <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-sm">
            On {new Date(`${filterDate}T00:00:00`).toLocaleDateString()} you were marked:{' '}
            {filteredRecords.map((r) => statusBadge(r.status)).map((b, i) => <span key={i} className="mx-0.5">{b}</span>)}
          </div>
        ) : (
          <div className="p-3 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-sm">
            No attendance was recorded for you on {new Date(`${filterDate}T00:00:00`).toLocaleDateString()}.
          </div>
        )
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {summaryCards.map((card) => (
          <div key={card.label} className="bg-white rounded-xl shadow-sm p-6 flex items-center gap-4">
            <div className="w-12 h-12 bg-sky-50 rounded-lg flex items-center justify-center">
              <card.icon size={24} className="text-sky-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">{card.label}</p>
              <p className="text-2xl font-bold text-slate-900">{card.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Date</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Course</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Term</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Status</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRecords.map((record) => (
                <tr key={record.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm text-slate-900">{new Date(record.date).toLocaleDateString()}</td>
                  <td className="p-4 text-sm text-slate-600">
                    {record.courseId && typeof record.courseId === 'object' ? record.courseId.name : record.course && typeof record.course === 'object' ? record.course.name : '-'}
                  </td>
                  <td className="p-4 text-sm text-slate-600">{record.term || '-'}</td>
                  <td className="p-4">{statusBadge(record.status)}</td>
                  <td className="p-4 text-sm text-slate-600">{record.remarks || '-'}</td>
                </tr>
              ))}
              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-sm text-slate-500">
                    {filterDate ? 'No records for this date' : 'No attendance records found'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
