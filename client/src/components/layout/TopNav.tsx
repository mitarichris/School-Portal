import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import {
  LayoutDashboard, Users, BookOpen, GraduationCap, ClipboardList,
  CalendarCheck, CalendarDays, FileText, Megaphone,
  Building2, BookMarked, UserCheck, LogOut, ChevronDown, BarChart3, Wallet, Phone,
  Globe, QrCode, CalendarOff,
} from 'lucide-react';

interface LinkItem {
  to: string;
  labelKey: string;
  icon: React.ReactNode;
}

const roleLinks: Record<string, LinkItem[]> = {
  ADMIN: [
    { to: '/admin/dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/admin/levels-trades', labelKey: 'nav.levelsTrades', icon: <Building2 size={16} /> },
    { to: '/admin/users', labelKey: 'nav.users', icon: <Users size={16} /> },
    { to: '/admin/timetable', labelKey: 'nav.timetable', icon: <CalendarCheck size={16} /> },
    { to: '/admin/staff-attendance', labelKey: 'nav.staffAttendance', icon: <UserCheck size={16} /> },
    { to: '/admin/timesheets', labelKey: 'nav.timesheets', icon: <CalendarDays size={16} /> },
    { to: '/admin/leave-requests', labelKey: 'nav.leaveRequests', icon: <CalendarOff size={16} /> },
    { to: '/admin/attendance-qr', labelKey: 'nav.attendanceQr', icon: <QrCode size={16} /> },
    { to: '/admin/announcements', labelKey: 'nav.announcements', icon: <Megaphone size={16} /> },
  ],
  DOS: [
    { to: '/dos/dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/dos/students', labelKey: 'nav.students', icon: <GraduationCap size={16} /> },
    { to: '/dos/teachers', labelKey: 'nav.teachers', icon: <UserCheck size={16} /> },
    { to: '/dos/report-cards', labelKey: 'nav.reportCards', icon: <BarChart3 size={16} /> },
    { to: '/dos/timetable', labelKey: 'nav.timetableTeacher', icon: <CalendarCheck size={16} /> },
    { to: '/dos/staff-attendance', labelKey: 'nav.myAttendance', icon: <UserCheck size={16} /> },
    { to: '/attendance/timesheet', labelKey: 'nav.myTimesheet', icon: <CalendarDays size={16} /> },
    { to: '/attendance/leave', labelKey: 'nav.requestLeave', icon: <CalendarOff size={16} /> },
    { to: '/dos/announcements', labelKey: 'nav.announcements', icon: <Megaphone size={16} /> },
  ],
  DOD: [
    { to: '/dod/dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/dod/discipline', labelKey: 'nav.discipline', icon: <ClipboardList size={16} /> },
    { to: '/dod/students', labelKey: 'nav.students', icon: <GraduationCap size={16} /> },
    { to: '/dod/staff-attendance', labelKey: 'nav.myAttendance', icon: <UserCheck size={16} /> },
    { to: '/attendance/timesheet', labelKey: 'nav.myTimesheet', icon: <CalendarDays size={16} /> },
    { to: '/attendance/leave', labelKey: 'nav.requestLeave', icon: <CalendarOff size={16} /> },
    { to: '/dod/announcements', labelKey: 'nav.announcements', icon: <Megaphone size={16} /> },
  ],
  TEACHER: [
    { to: '/teacher/dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/teacher/courses', labelKey: 'nav.myCourses', icon: <BookOpen size={16} /> },
    { to: '/teacher/attendance', labelKey: 'nav.attendance', icon: <CalendarCheck size={16} /> },
    { to: '/teacher/timetable', labelKey: 'nav.myTimetable', icon: <CalendarDays size={16} /> },
    { to: '/attendance/timesheet', labelKey: 'nav.myTimesheet', icon: <CalendarDays size={16} /> },
    { to: '/attendance/leave', labelKey: 'nav.requestLeave', icon: <CalendarOff size={16} /> },
    { to: '/teacher/announcements', labelKey: 'nav.announcements', icon: <Megaphone size={16} /> },
  ],
  STUDENT: [
    { to: '/student/dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/student/courses', labelKey: 'nav.myCourses', icon: <BookOpen size={16} /> },
    { to: '/student/results', labelKey: 'nav.results', icon: <FileText size={16} /> },
    { to: '/student/attendance', labelKey: 'nav.attendance', icon: <CalendarCheck size={16} /> },
    { to: '/student/timetable', labelKey: 'nav.timetable', icon: <CalendarDays size={16} /> },
    { to: '/student/announcements', labelKey: 'nav.announcements', icon: <Megaphone size={16} /> },
  ],
  PARENT: [
    { to: '/parent/dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/parent/children', labelKey: 'nav.myChildren', icon: <GraduationCap size={16} /> },
    { to: '/parent/school-contacts', labelKey: 'nav.schoolContact', icon: <Phone size={16} /> },
    { to: '/parent/announcements', labelKey: 'nav.announcements', icon: <Megaphone size={16} /> },
  ],
  BURSAR: [
    { to: '/bursar/dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/bursar/transactions', labelKey: 'nav.transactions', icon: <BookMarked size={16} /> },
    { to: '/bursar/payments', labelKey: 'nav.payments', icon: <Wallet size={16} /> },
    { to: '/bursar/staff-attendance', labelKey: 'nav.myAttendance', icon: <UserCheck size={16} /> },
    { to: '/attendance/timesheet', labelKey: 'nav.myTimesheet', icon: <CalendarDays size={16} /> },
    { to: '/attendance/leave', labelKey: 'nav.requestLeave', icon: <CalendarOff size={16} /> },
    { to: '/bursar/announcements', labelKey: 'nav.announcements', icon: <Megaphone size={16} /> },
  ],
};

const sectionLabels: Record<string, string> = {
  ADMIN: 'section.administration',
  TEACHER: 'section.teaching',
  STUDENT: 'section.learning',
  PARENT: 'section.parent',
  DOS: 'section.deanOfStudies',
  DOD: 'section.deanOfDiscipline',
  BURSAR: 'section.finance',
};

export function TopNav() {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!user) return null;

  const links = roleLinks[user.role] || [];

  const isActive = (to: string) => {
    if (to === location.pathname) return true;
    if (to !== '/' && location.pathname.startsWith(to) && to.split('/').length >= 3) return true;
    return false;
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'fr' : 'en');
  };

  return (
    <header className="sticky top-0 z-50 bg-blue-950 text-white shadow-md">
      <div className="flex items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 h-14 sm:h-16">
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
              title={t(link.labelKey as any)}
              className={({ isActive: active }) =>
                `flex items-center gap-2 px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-colors ${
                  active || isActive(link.to)
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:bg-blue-900 hover:text-white'
                }`
              }
            >
              {link.icon}
              <span>{t(link.labelKey as any)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            onClick={toggleLanguage}
            title={language === 'en' ? 'Switch to French' : "Passer a l'anglais"}
            className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg text-blue-400 hover:text-white hover:bg-blue-900 transition-colors"
          >
            <Globe size={16} />
            <span className="text-xs ml-0.5 font-medium hidden sm:inline">{language.toUpperCase()}</span>
          </button>

          <div className="hidden md:flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-sky-500 flex items-center justify-center text-sm font-medium shrink-0">
              {user.firstName[0]}{user.lastName[0]}
            </div>
            <div className="text-sm leading-tight">
              <p className="font-medium">{user.firstName} {user.lastName}</p>
              <p className="text-blue-400 text-xs">{t(sectionLabels[user.role] as any)}</p>
            </div>
          </div>
          <button
            onClick={logout}
            title={t('auth.logout')}
            className="hidden md:flex items-center justify-center w-9 h-9 rounded-lg text-blue-400 hover:text-white hover:bg-blue-900 transition-colors"
          >
            <LogOut size={18} />
          </button>

          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="lg:hidden flex items-center gap-1.5 px-2 sm:px-3 py-2 rounded-lg bg-blue-900 text-xs sm:text-sm font-medium hover:bg-blue-800 transition-colors"
          >
            {t('nav.menu')} <ChevronDown size={16} className={`transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <>
          <div className="fixed inset-0 top-14 sm:top-16 z-40 lg:hidden" onClick={() => setMenuOpen(false)} />
          <nav className="lg:hidden absolute left-0 right-0 top-14 sm:top-16 z-50 bg-blue-950 border-t border-blue-900 shadow-xl max-h-[calc(100vh-3.5rem)] sm:max-h-[calc(100vh-4rem)] overflow-y-auto">
            <div className="md:hidden flex items-center gap-2 p-4 border-b border-blue-900">
              <div className="w-9 h-9 rounded-full bg-sky-500 flex items-center justify-center text-sm font-medium shrink-0">
                {user.firstName[0]}{user.lastName[0]}
              </div>
              <div className="text-sm leading-tight flex-1 min-w-0">
                <p className="font-medium truncate">{user.firstName} {user.lastName}</p>
                <p className="text-blue-400 text-xs">{t(sectionLabels[user.role] as any)}</p>
              </div>
              <button
                onClick={logout}
                title={t('auth.logout')}
                className="flex items-center justify-center w-9 h-9 rounded-lg text-blue-400 hover:text-white hover:bg-blue-900 transition-colors"
              >
                <LogOut size={18} />
              </button>
            </div>

            <div className="flex items-center gap-2 p-3 border-b border-blue-900">
              <button
                onClick={toggleLanguage}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-blue-900 hover:text-white transition-colors flex-1"
              >
                <Globe size={16} />
                {language === 'en' ? 'Francais' : 'English'}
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
                  <span>{t(link.labelKey as any)}</span>
                </NavLink>
              ))}
            </div>
          </nav>
        </>
      )}
    </header>
  );
}
