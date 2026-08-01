import { useState, useEffect } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { CalendarCheck, CalendarX, Calendar, AlertCircle } from 'lucide-react';
import type { Attendance } from '../../types';

export default function AttendancePage() {
  const { user } = useAuth();
  const [records, setRecords] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const summaryCards = [
    { label: 'Total Days', value: total, icon: Calendar, color: 'bg-slate-500' },
    { label: 'Present', value: present, icon: CalendarCheck, color: 'bg-emerald-500' },
    { label: 'Absent', value: absent, icon: CalendarX, color: 'bg-red-500' },
    { label: 'Late', value: late, icon: AlertCircle, color: 'bg-amber-500' },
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
      <div className="flex items-center gap-3">
        <CalendarCheck className="text-indigo-600" size={28} />
        <h1 className="text-2xl font-bold text-slate-900">Attendance</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {summaryCards.map((card) => (
          <div key={card.label} className="bg-white rounded-xl shadow-sm p-6 flex items-center gap-4">
            <div className={`w-12 h-12 ${card.color} rounded-lg flex items-center justify-center`}>
              <card.icon size={24} className="text-white" />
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
                <th className="text-left p-4 text-sm font-medium text-slate-500">Status</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {records.map((record) => (
                <tr key={record.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm text-slate-900">{new Date(record.date).toLocaleDateString()}</td>
                  <td className="p-4">{statusBadge(record.status)}</td>
                  <td className="p-4 text-sm text-slate-600">{record.remarks || '-'}</td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-4 text-center text-sm text-slate-500">No attendance records found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
