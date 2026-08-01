import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import {
  LayoutDashboard, Users, BookOpen, GraduationCap, ClipboardList,
  CalendarCheck, FileText, Megaphone,
  Building2, BookMarked, UserCheck, LogOut, X, ChevronRight,
} from 'lucide-react';
import { useState } from 'react';

interface LinkItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const roleLinks: Record<string, LinkItem[]> = {
  ADMIN: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { to: '/admin/users', label: 'Users', icon: <Users size={18} /> },
    { to: '/admin/students', label: 'Students', icon: <GraduationCap size={18} /> },
    { to: '/admin/teachers', label: 'Teachers', icon: <UserCheck size={18} /> },
    { to: '/admin/classes', label: 'Classes', icon: <Building2 size={18} /> },
    { to: '/admin/departments', label: 'Trades', icon: <Building2 size={18} /> },
    { to: '/admin/parents', label: 'Parents', icon: <Users size={18} /> },

    { to: '/admin/courses', label: 'Courses', icon: <BookOpen size={18} /> },
    { to: '/admin/announcements', label: 'Announcements', icon: <Megaphone size={18} /> },
  ],
  TEACHER: [
    { to: '/teacher/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { to: '/teacher/courses', label: 'My Courses', icon: <BookOpen size={18} /> },
    { to: '/teacher/notes', label: 'Notes', icon: <FileText size={18} /> },
    { to: '/teacher/assignments', label: 'Assignments', icon: <ClipboardList size={18} /> },
    { to: '/teacher/exams', label: 'Exams', icon: <BookMarked size={18} /> },
    { to: '/teacher/attendance', label: 'Attendance', icon: <CalendarCheck size={18} /> },
  ],
  STUDENT: [
    { to: '/student/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { to: '/student/courses', label: 'My Courses', icon: <BookOpen size={18} /> },
    { to: '/student/assignments', label: 'Assignments', icon: <ClipboardList size={18} /> },
    { to: '/student/results', label: 'Results', icon: <FileText size={18} /> },
    { to: '/student/attendance', label: 'Attendance', icon: <CalendarCheck size={18} /> },
  ],
  PARENT: [
    { to: '/parent/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { to: '/parent/children', label: 'My Children', icon: <GraduationCap size={18} /> },
  ],
};

const sectionLabels: Record<string, string> = {
  ADMIN: 'Administration',
  TEACHER: 'Teaching',
  STUDENT: 'Learning',
  PARENT: 'Parent',
};

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);

  if (!user) return null;

  const links = roleLinks[user.role] || [];

  const isActive = (to: string) => {
    if (to === location.pathname) return true;
    if (to !== '/' && location.pathname.startsWith(to) && to.split('/').length >= 3) return true;
    return false;
  };

  return (
    <>
      {open && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />
      )}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white flex flex-col transform transition-transform duration-200 lg:relative lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between p-4 border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <BookOpen size={18} className="text-white" />
            </div>
            <h1 className="text-lg font-bold">SchoolHub</h1>
          </div>
          <button onClick={onClose} className="lg:hidden text-slate-400 hover:text-white"><X size={20} /></button>
        </div>

        <div className="px-4 pt-4 pb-1 shrink-0">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            {sectionLabels[user.role] || 'Menu'}
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-2 space-y-0.5 scrollbar-thin">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              onClick={onClose}
              className={({ isActive: active }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  active || isActive(link.to)
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              {({ isActive: active }) => (
                <>
                  <span className={`shrink-0 ${active || isActive(link.to) ? 'text-white' : 'text-slate-400'}`}>
                    {link.icon}
                  </span>
                  <span className="flex-1 truncate">{link.label}</span>
                  {(active || isActive(link.to)) && (
                    <ChevronRight size={14} className="shrink-0" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="shrink-0 border-t border-slate-700">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-800 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-sm font-medium shrink-0">
              {user.firstName[0]}{user.lastName[0]}
            </div>
            <div className="text-sm text-left flex-1 min-w-0">
              <p className="font-medium truncate">{user.firstName} {user.lastName}</p>
              <p className="text-slate-400 text-xs truncate">{user.role}</p>
            </div>
          </button>
          {profileOpen && (
            <div className="px-4 pb-3">
              <button
                onClick={logout}
                className="flex items-center gap-2 text-slate-400 hover:text-white text-sm w-full px-3 py-2 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
