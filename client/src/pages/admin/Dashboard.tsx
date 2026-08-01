import { useState, useEffect, useCallback } from 'react';
import api from '../../api/client';
import { LayoutDashboard, Users, BookOpen, GraduationCap, UserCheck, Activity, RefreshCw } from 'lucide-react';
import type { User, Student, Teacher } from '../../types';

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number | string; icon: React.ElementType; color: string }) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6 flex items-center gap-4">
      <div className={`w-12 h-12 ${color} rounded-lg flex items-center justify-center shrink-0`}>
        <Icon size={24} className="text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6 flex items-center gap-4 animate-pulse">
      <div className="w-12 h-12 bg-slate-200 rounded-lg" />
      <div className="space-y-2 flex-1">
        <div className="h-3 bg-slate-200 rounded w-20" />
        <div className="h-6 bg-slate-200 rounded w-12" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [uRes, sRes, tRes] = await Promise.all([
        api.get('/users'),
        api.get('/students'),
        api.get('/teachers'),
      ]);
      setUsers(uRes.data?.users || []);
      setStudents(sRes.data?.students || []);
      setTeachers(tRes.data?.teachers || []);
    } catch {
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await fetchData();
      } catch {
        if (!cancelled) setError('Failed to load dashboard data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [fetchData]);

  const handleRetry = async () => {
    setLoading(true);
    setError('');
    try {
      await fetchData();
    } catch {
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <LayoutDashboard className="text-indigo-600" size={28} />
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-700 mb-3">{error}</p>
          <button onClick={handleRetry} className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
            <RefreshCw size={16} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const stats = [
    { label: 'Total Users', value: users.length, icon: Users, color: 'bg-blue-500' },
    { label: 'Students', value: students.length, icon: GraduationCap, color: 'bg-emerald-500' },
    { label: 'Teachers', value: teachers.length, icon: BookOpen, color: 'bg-purple-500' },
    { label: 'Parents', value: users.filter((u) => u.role === 'PARENT').length, icon: UserCheck, color: 'bg-amber-500' },
  ];

  const recentUsers = [...users].sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()).slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <LayoutDashboard className="text-indigo-600" size={28} />
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
          : stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
      </div>

      <div className="bg-white rounded-xl shadow-sm">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Activity size={20} className="text-slate-500" />
            <h2 className="text-xl font-semibold text-slate-900">Recent Activity</h2>
          </div>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="space-y-4 animate-pulse">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-slate-200 rounded-full" />
                  <div className="h-4 bg-slate-200 rounded flex-1" />
                </div>
              ))}
            </div>
          ) : recentUsers.length === 0 ? (
            <p className="text-slate-500 text-sm">No recent activity</p>
          ) : (
            <ul className="space-y-4">
              {recentUsers.map((u) => (
                <li key={u.id} className="flex items-center gap-3 text-sm text-slate-600">
                  <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center shrink-0">
                    <Users size={14} className="text-slate-400" />
                  </div>
                  <span>
                    <strong className="text-slate-800">{u.firstName} {u.lastName}</strong> joined as{' '}
                    <span className="capitalize">{u.role.toLowerCase()}</span>
                  </span>
                  <span className="ml-auto text-xs text-slate-400 shrink-0">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
