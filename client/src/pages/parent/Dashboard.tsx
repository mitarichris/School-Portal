import { useState, useEffect, useCallback } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import { LayoutDashboard, Users, GraduationCap, BookOpen, AlertTriangle, Megaphone, RefreshCw } from 'lucide-react';
import type { Announcement } from '../../types';

interface ChildStats {
  marksCount: number;
  attendanceRate: number;
  disciplineCount: number;
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6 animate-pulse">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-slate-200 rounded-full" />
        <div className="space-y-2">
          <div className="h-4 bg-slate-200 rounded w-28" />
          <div className="h-3 bg-slate-200 rounded w-16" />
        </div>
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-4 bg-slate-200 rounded" />
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [childStats, setChildStats] = useState<Record<string, ChildStats>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    const [anonRes] = await Promise.all([
      api.get('/announcements'),
    ]);
    setAnnouncements(anonRes.data?.announcements || []);

    const children = user?.parent?.children || [];
    const statsMap: Record<string, ChildStats> = {};

    await Promise.all(
      children.map(async (child) => {
        try {
          const [marksRes, attendRes, discRes] = await Promise.all([
            api.get(`/marks/student/${child.id}`),
            api.get(`/attendance/student/${child.id}`),
            api.get('/discipline'),
          ]);

          const marks = marksRes.data?.marks || [];
          const attendance = attendRes.data?.records || [];
          const discipline = discRes.data?.records || [];

          const total = attendance.length;
          const present = attendance.filter((r: { status: string }) => r.status === 'PRESENT').length;

          statsMap[child.id] = {
            marksCount: marks.length,
            attendanceRate: total > 0 ? Math.round((present / total) * 100) : 0,
            disciplineCount: discipline.filter((d: { studentId: string }) => d.studentId === child.id).length,
          };
        } catch {
          statsMap[child.id] = { marksCount: 0, attendanceRate: 0, disciplineCount: 0 };
        }
      })
    );

    setChildStats(statsMap);
  }, [user]);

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
          <h1 className="text-2xl font-bold text-slate-900">Parent Dashboard</h1>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-700 mb-3">{error}</p>
          <button onClick={handleRetry} className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
            <RefreshCw size={16} /> Retry
          </button>
        </div>
      </div>
    );
  }

  const fullName = `${user?.firstName} ${user?.lastName}`;
  const children = user?.parent?.children || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <LayoutDashboard className="text-indigo-600" size={28} />
        <h1 className="text-2xl font-bold text-slate-900">Parent Dashboard</h1>
      </div>

      {!loading && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-semibold text-slate-900">Welcome, {fullName}!</h2>
          <p className="text-slate-500 text-sm mt-1">
            {children.length === 1
              ? 'You have 1 child enrolled.'
              : `You have ${children.length} children enrolled.`}
          </p>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: Math.max(children.length, 1) }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : children.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {children.map((child) => {
            const stats = childStats[child.id];
            return (
              <div key={child.id} className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center shrink-0">
                    <GraduationCap size={20} className="text-indigo-600" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900 truncate">
                      {child.userId && typeof child.userId === 'object' ? `${child.userId.firstName} ${child.userId.lastName}` : '-'}
                    </h3>
                    <p className="text-xs text-slate-500">{child.class?.name || 'No class'}</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1 text-slate-500">
                      <BookOpen size={14} /> Subjects
                    </span>
                    <span className="font-medium">{stats?.marksCount ?? 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1 text-slate-500">
                      <Users size={14} /> Attendance
                    </span>
                    <span className="font-medium">{stats?.attendanceRate ?? 0}%</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1 text-slate-500">
                      <AlertTriangle size={14} /> Discipline
                    </span>
                    <span className="font-medium">{stats?.disciplineCount ?? 0}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center">
          <Users size={48} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500">No children linked to your account.</p>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Megaphone size={20} className="text-slate-500" />
            <h2 className="text-xl font-semibold text-slate-900">Recent Announcements</h2>
          </div>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="space-y-4 animate-pulse">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-full" />
                </div>
              ))}
            </div>
          ) : announcements.length === 0 ? (
            <p className="text-slate-500 text-sm">No announcements</p>
          ) : (
            <ul className="space-y-4">
              {announcements.slice(0, 5).map((ann) => (
                <li key={ann.id} className="pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                  <h3 className="font-medium text-slate-900">{ann.title}</h3>
                  <p className="text-sm text-slate-600 mt-1">{ann.content}</p>
                  <p className="text-xs text-slate-400 mt-1">{new Date(ann.createdAt).toLocaleDateString()}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
