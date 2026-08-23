import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import {
  LayoutDashboard, Users, BookOpen, GraduationCap, UserCheck, Activity,
  RefreshCw, Building2, Layers, ChevronRight,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip as ReTooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import PageHeader from '../../components/common/PageHeader';
import DayOffsPanel from '../../components/common/DayOffsPanel';
import WelcomeBanner from '../../components/common/WelcomeBanner';
import PieChartCard from '../../components/common/PieChartCard';
import StatCard from '../../components/common/StatCard';
import type { User, Student, Teacher, Department } from '../../types';

const ROLE_COLORS: Record<string, string> = {
  ADMIN: '#8b5cf6',
  DOS: '#06b6d4',
  DOD: '#f43f5e',
  BURSAR: '#14b8a6',
  TEACHER: '#0ea5e9',
  STUDENT: '#10b981',
  PARENT: '#f59e0b',
};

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
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [uRes, sRes, tRes, dRes] = await Promise.all([
        api.get('/users'),
        api.get('/students'),
        api.get('/teachers'),
        api.get('/departments'),
      ]);
      setUsers(uRes.data?.users || []);
      setStudents(sRes.data?.students || []);
      setTeachers(tRes.data?.teachers || []);
      setDepartments(dRes.data?.departments || []);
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
        <PageHeader icon={LayoutDashboard} title="Dashboard" subtitle="Overview of your school at a glance" />
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-700 mb-3">{error}</p>
          <button onClick={handleRetry} className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
            <RefreshCw size={16} />
            Retry
          </button>
        </div>

        <DayOffsPanel admin />
      </div>
    );
  }

  const uniqueLevels = new Set(departments.map((d) => d.level).filter(Boolean)).size;
  const stats = [
    { label: 'Total Users', value: users.length, icon: Users, to: '/admin/users' },
    { label: 'Students', value: students.length, icon: GraduationCap, to: '/admin/users?role=STUDENT' },
    { label: 'Teachers', value: teachers.length, icon: BookOpen, to: '/admin/users?role=TEACHER' },
    { label: 'Parents', value: users.filter((u) => u.role === 'PARENT').length, icon: UserCheck, to: '/admin/users?role=PARENT' },
    { label: 'Total Levels', value: uniqueLevels, icon: Layers, to: '/admin/levels-trades' },
    { label: 'Total Trades', value: departments.length, icon: Building2, to: '/admin/levels-trades' },
  ];

  const roleData = Object.keys(ROLE_COLORS)
    .map((role) => ({
      name: role.charAt(0) + role.slice(1).toLowerCase(),
      value: users.filter((u) => u.role === role).length,
      color: ROLE_COLORS[role],
    }))
    .filter((d) => d.value > 0);

  const tradeCounts = new Map<string, number>();
  for (const s of students) {
    const trade =
      s.departmentId && typeof s.departmentId === 'object'
        ? s.departmentId.name
        : s.department?.name;
    if (!trade) continue;
    tradeCounts.set(trade, (tradeCounts.get(trade) || 0) + 1);
  }
  const tradeData = [...tradeCounts.entries()]
    .map(([name, count]) => ({ trade: name, students: count }));

  const recentUsers = [...users].sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()).slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader icon={LayoutDashboard} title="Dashboard" subtitle="Overview of your school at a glance" />

      <WelcomeBanner subtitle="Here is what is happening in your school today." />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
          : stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {!loading && (
          <>
            <PieChartCard title="Users by Role" data={roleData} loading={loading} />

            <div className="bg-white rounded-xl shadow-sm flex flex-col">
              <div className="p-5 border-b border-slate-200">
                <h2 className="text-lg font-semibold text-slate-900">Students per Trade</h2>
              </div>
              <div className="p-5 h-72">
                {tradeData.length === 0 ? (
                  <div className="h-full flex items-center justify-center">
                    <p className="text-sm text-slate-400">No student enrollment data yet</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={tradeData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="trade" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                      <ReTooltip cursor={{ fill: '#f1f5f9' }} />
                      <Bar dataKey="students" fill="#0ea5e9" radius={[6, 6, 0, 0]} maxBarSize={48} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </>
        )}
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

      <Link
        to="/admin/users"
        className="flex items-center justify-between bg-white rounded-xl shadow-sm p-5 hover:shadow-md transition-shadow"
      >
        <span className="font-medium text-slate-900">Manage all users</span>
        <ChevronRight size={18} className="text-slate-400" />
      </Link>

      <DayOffsPanel admin />
    </div>
  );
}
