import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import {
  LayoutDashboard, Users, BookOpen, GraduationCap, ClipboardList,
  CalendarCheck, CalendarDays, FileText, Megaphone,
  Building2, BookMarked, UserCheck, LogOut, ChevronDown, BarChart3, Wallet, Phone,
} from 'lucide-react';

interface LinkItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const roleLinks: Record<string, LinkItem[]> = {
  ADMIN: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/admin/levels-trades', label: 'Levels & Trades', icon: <Building2 size={16} /> },
    { to: '/admin/users', label: 'Users', icon: <Users size={16} /> },
    { to: '/admin/timetable', label: 'Timetable', icon: <CalendarCheck size={16} /> },
    { to: '/admin/staff-attendance', label: 'Staff Attendance', icon: <UserCheck size={16} /> },
    { to: '/admin/announcements', label: 'Announcements', icon: <Megaphone size={16} /> },
  ],
  DOS: [
    { to: '/dos/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/dos/students', label: 'Students', icon: <GraduationCap size={16} /> },
    { to: '/dos/teachers', label: 'Teachers', icon: <UserCheck size={16} /> },
    { to: '/dos/report-cards', label: 'Report Cards', icon: <BarChart3 size={16} /> },
    { to: '/dos/timetable', label: 'Timetable & Teacher Attendance', icon: <CalendarCheck size={16} /> },
    { to: '/dos/staff-attendance', label: 'My Attendance', icon: <UserCheck size={16} /> },
    { to: '/dos/announcements', label: 'Announcements', icon: <Megaphone size={16} /> },
  ],
  DOD: [
    { to: '/dod/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/dod/discipline', label: 'Discipline', icon: <ClipboardList size={16} /> },
    { to: '/dod/students', label: 'Students', icon: <GraduationCap size={16} /> },
    { to: '/dod/staff-attendance', label: 'My Attendance', icon: <UserCheck size={16} /> },
    { to: '/dod/announcements', label: 'Announcements', icon: <Megaphone size={16} /> },
  ],
  TEACHER: [
    { to: '/teacher/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/teacher/courses', label: 'My Courses', icon: <BookOpen size={16} /> },
    { to: '/teacher/attendance', label: 'Attendance', icon: <CalendarCheck size={16} /> },
    { to: '/teacher/timetable', label: 'My Timetable', icon: <CalendarDays size={16} /> },
    { to: '/teacher/announcements', label: 'Announcements', icon: <Megaphone size={16} /> },
  ],
  STUDENT: [
    { to: '/student/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/student/courses', label: 'My Courses', icon: <BookOpen size={16} /> },
    { to: '/student/results', label: 'Results', icon: <FileText size={16} /> },
    { to: '/student/attendance', label: 'Attendance', icon: <CalendarCheck size={16} /> },
    { to: '/student/timetable', label: 'Timetable', icon: <CalendarDays size={16} /> },
    { to: '/student/announcements', label: 'Announcements', icon: <Megaphone size={16} /> },
  ],
  PARENT: [
    { to: '/parent/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/parent/children', label: 'My Children', icon: <GraduationCap size={16} /> },
    { to: '/parent/school-contacts', label: 'School Contact', icon: <Phone size={16} /> },
    { to: '/parent/announcements', label: 'Announcements', icon: <Megaphone size={16} /> },
  ],
  BURSAR: [
    { to: '/bursar/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/bursar/transactions', label: 'Transactions', icon: <BookMarked size={16} /> },
    { to: '/bursar/payments', label: 'Payments', icon: <Wallet size={16} /> },
    { to: '/bursar/staff-attendance', label: 'My Attendance', icon: <UserCheck size={16} /> },
    { to: '/bursar/announcements', label: 'Announcements', icon: <Megaphone size={16} /> },
  ],
};

const sectionLabels: Record<string, string> = {
  ADMIN: 'Administration',
  TEACHER: 'Teaching',
  STUDENT: 'Learning',
  PARENT: 'Parent',
  DOS: 'Dean of Studies',
  DOD: 'Dean of Discipline',
  BURSAR: 'Finance',
};

export function TopNav() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!user) return null;

  const links = roleLinks[user.role] || [];

  const isActive = (to: string) => {
    if (to === location.pathname) return true;
    if (to !== '/' && location.pathname.startsWith(to) && to.split('/').length >= 3) return true;
    return false;
  };

  return (
    <header className="sticky top-0 z-50 bg-blue-950 text-white shadow-md">
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 h-16">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 bg-sky-600 rounded-lg flex items-center justify-center">
            <BookOpen size={18} className="text-white" />
          </div>
          <h1 className="text-lg font-bold hidden sm:block">SchoolHub</h1>
        </div>

        <nav className="hidden lg:flex items-center gap-1 flex-1 overflow-x-auto scrollbar-thin">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              title={link.label}
              className={({ isActive: active }) =>
                `flex items-center gap-2 px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-colors ${
                  active || isActive(link.to)
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:bg-blue-900 hover:text-white'
                }`
              }
            >
              {link.icon}
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="hidden md:flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-sky-500 flex items-center justify-center text-sm font-medium shrink-0">
              {user.firstName[0]}{user.lastName[0]}
            </div>
            <div className="text-sm leading-tight">
              <p className="font-medium">{user.firstName} {user.lastName}</p>
              <p className="text-blue-400 text-xs">{sectionLabels[user.role] || user.role}</p>
            </div>
          </div>
          <button
            onClick={logout}
            title="Logout"
            className="hidden md:flex items-center justify-center w-9 h-9 rounded-lg text-blue-400 hover:text-white hover:bg-blue-900 transition-colors"
          >
            <LogOut size={18} />
          </button>

          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="lg:hidden flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-900 text-sm font-medium hover:bg-blue-800 transition-colors"
          >
            Menu <ChevronDown size={16} className={`transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <>
          <div className="fixed inset-0 top-16 z-40 lg:hidden" onClick={() => setMenuOpen(false)} />
          <nav className="lg:hidden absolute left-0 right-0 top-16 z-50 bg-blue-950 border-t border-blue-900 shadow-xl max-h-[calc(100vh-4rem)] overflow-y-auto">
            <div className="md:hidden flex items-center gap-2 p-4 border-b border-blue-900">
              <div className="w-9 h-9 rounded-full bg-sky-500 flex items-center justify-center text-sm font-medium shrink-0">
                {user.firstName[0]}{user.lastName[0]}
              </div>
              <div className="text-sm leading-tight flex-1 min-w-0">
                <p className="font-medium truncate">{user.firstName} {user.lastName}</p>
                <p className="text-blue-400 text-xs">{sectionLabels[user.role] || user.role}</p>
              </div>
              <button
                onClick={logout}
                title="Logout"
                className="flex items-center justify-center w-9 h-9 rounded-lg text-blue-400 hover:text-white hover:bg-blue-900 transition-colors"
              >
                <LogOut size={18} />
              </button>
            </div>
            <div className="p-3 space-y-0.5">
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive: active }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                      active || isActive(link.to)
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-300 hover:bg-blue-900 hover:text-white'
                    }`
                  }
                >
                  {link.icon}
                  <span>{link.label}</span>
                </NavLink>
              ))}
            </div>
          </nav>
        </>
      )}
    </header>
  );
}
