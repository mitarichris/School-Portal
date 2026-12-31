import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BRAND } from '../../brand';
import { useAuth } from '../../context/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import {
  LayoutDashboard, Users, BookOpen, GraduationCap, ClipboardList,
  CalendarCheck, CalendarDays, FileText, Megaphone,
  Building2, BookMarked, UserCheck, LogOut, ChevronDown, Wallet, Phone,
  Globe, CalendarOff, X,
} from 'lucide-react';

interface LinkItem {
  to: string;
  labelKey: string;
  icon: React.ReactNode;
}

const calendarLink: LinkItem = {
  to: '/calendar',
  labelKey: 'nav.calendar',
  icon: <CalendarDays size={18} />,
};

const roleLinks: Record<string, LinkItem[]> = {
  ADMIN: [
    { to: '/admin/dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard size={18} /> },
    { to: '/admin/levels-trades', labelKey: 'nav.levelsTrades', icon: <Building2 size={18} /> },
    { to: '/admin/users', labelKey: 'nav.users', icon: <Users size={18} /> },
    { to: '/admin/timetable', labelKey: 'nav.timetable', icon: <CalendarCheck size={18} /> },
    { to: '/admin/staff-attendance', labelKey: 'nav.attendance', icon: <UserCheck size={18} /> },
    { to: '/admin/announcements', labelKey: 'nav.announcements', icon: <Megaphone size={18} /> },
  ],
  DOS: [
    { to: '/dos/dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard size={18} /> },
    { to: '/dos/students', labelKey: 'nav.studentsAndReports', icon: <GraduationCap size={18} /> },
    { to: '/dos/teachers', labelKey: 'nav.teachersAndTimetable', icon: <UserCheck size={18} /> },
    { to: '/dos/staff-attendance', labelKey: 'nav.myAttendanceAndLeave', icon: <CalendarCheck size={18} /> },
    { to: '/dos/announcements', labelKey: 'nav.announcements', icon: <Megaphone size={18} /> },
  ],
  DOD: [
    { to: '/dod/dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard size={18} /> },
    { to: '/dod/discipline', labelKey: 'nav.discipline', icon: <ClipboardList size={18} /> },
    { to: '/dod/students', labelKey: 'nav.students', icon: <GraduationCap size={18} /> },
    { to: '/dod/staff-attendance', labelKey: 'nav.myAttendance', icon: <CalendarCheck size={18} /> },
    { to: '/attendance/leave', labelKey: 'nav.requestLeave', icon: <CalendarOff size={18} /> },
    { to: '/dod/announcements', labelKey: 'nav.announcements', icon: <Megaphone size={18} /> },
  ],
  TEACHER: [
    { to: '/teacher/dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard size={18} /> },
    { to: '/teacher/courses', labelKey: 'nav.coursesAndTimetable', icon: <BookOpen size={18} /> },
    { to: '/teacher/attendance', labelKey: 'nav.attendanceAndTimesheet', icon: <CalendarCheck size={18} /> },
    { to: '/attendance/leave', labelKey: 'nav.requestLeave', icon: <CalendarOff size={18} /> },
    { to: '/teacher/announcements', labelKey: 'nav.announcements', icon: <Megaphone size={18} /> },
  ],
  STUDENT: [
    { to: '/student/dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard size={18} /> },
    { to: '/student/courses', labelKey: 'nav.myCourses', icon: <BookOpen size={18} /> },
    { to: '/student/results', labelKey: 'nav.results', icon: <FileText size={18} /> },
    { to: '/student/attendance', labelKey: 'nav.attendance', icon: <CalendarCheck size={18} /> },
    { to: '/student/timetable', labelKey: 'nav.timetable', icon: <CalendarDays size={18} /> },
    { to: '/student/announcements', labelKey: 'nav.announcements', icon: <Megaphone size={18} /> },
  ],
  PARENT: [
    { to: '/parent/dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard size={18} /> },
    { to: '/parent/children', labelKey: 'nav.myChildren', icon: <GraduationCap size={18} /> },
    { to: '/parent/school-contacts', labelKey: 'nav.schoolContact', icon: <Phone size={18} /> },
    { to: '/parent/announcements', labelKey: 'nav.announcements', icon: <Megaphone size={18} /> },
  ],
  BURSAR: [
    { to: '/bursar/dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard size={18} /> },
    { to: '/bursar/transactions', labelKey: 'nav.transactions', icon: <BookMarked size={18} /> },
    { to: '/bursar/payments', labelKey: 'nav.payments', icon: <Wallet size={18} /> },
    { to: '/bursar/staff-attendance', labelKey: 'nav.myAttendance', icon: <CalendarCheck size={18} /> },
    { to: '/attendance/leave', labelKey: 'nav.requestLeave', icon: <CalendarOff size={18} /> },
    { to: '/bursar/announcements', labelKey: 'nav.announcements', icon: <Megaphone size={18} /> },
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

export function Sidebar() {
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

  const renderLinks = (items: LinkItem[]) => items.map((link) => (
    <NavLink
      key={link.to}
      to={link.to}
      end
      onClick={() => setMenuOpen(false)}
      className={({ isActive: active }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
          active || isActive(link.to)
            ? 'bg-sky-600 text-white'
            : 'text-slate-300 hover:bg-blue-900 hover:text-white'
        }`
      }
    >
      {link.icon}
      <span className="truncate">{t(link.labelKey as any)}</span>
    </NavLink>
  ));

  const sidebarContent = (
    <div className="flex flex-col h-full bg-blue-950 text-white">
      <div className="h-16 flex items-center gap-3 px-5 border-b border-blue-900 shrink-0">
        <div className="w-9 h-9 bg-sky-600 rounded-lg flex items-center justify-center shrink-0">
          <BookOpen size={19} className="text-white" />
        </div>
        <span className="text-lg font-bold truncate">{BRAND.name}</span>
        <button
          type="button"
          onClick={() => setMenuOpen(false)}
          className="lg:hidden ml-auto p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-blue-900"
          aria-label={t('common.close')}
        ><X size={18} /></button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-5">
        <div className="space-y-1">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-blue-400">
            {t(sectionLabels[user.role] as any)}
          </p>
          {renderLinks(links)}
        </div>
        <div className="space-y-1 border-t border-blue-900 pt-4">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-blue-400">
            {t('section.general' as any)}
          </p>
          {renderLinks([calendarLink])}
        </div>
      </nav>

      <div className="p-3 pb-14 lg:pb-3 border-t border-blue-900 space-y-2 shrink-0">
        <button
          type="button"
          onClick={toggleLanguage}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-blue-900 hover:text-white transition-colors"
        >
          <Globe size={16} />
          <span>{language === 'en' ? 'Francais' : 'English'}</span>
          <span className="ml-auto text-xs text-blue-400">{language.toUpperCase()}</span>
        </button>
        <div className="flex items-center gap-2.5 px-2 pt-1">
          <div className="w-9 h-9 rounded-full bg-sky-500 flex items-center justify-center text-sm font-medium shrink-0">
            {user.firstName[0]}{user.lastName[0]}
          </div>
          <div className="text-sm leading-tight min-w-0 flex-1">
            <p className="font-medium truncate">{user.firstName} {user.lastName}</p>
            <p className="text-blue-400 text-xs truncate">{t(sectionLabels[user.role] as any)}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-red-600/90 hover:text-white transition-colors"
        >
          <LogOut size={16} />
          <span>{t('auth.logout')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 z-50 shadow-lg">
        {sidebarContent}
      </aside>

      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-40 bg-blue-950 text-white shadow-md h-14 flex items-center justify-between px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 bg-sky-600 rounded-lg flex items-center justify-center shrink-0">
            <BookOpen size={18} className="text-white" />
          </div>
          <span className="text-lg font-bold truncate">{BRAND.name}</span>
        </div>
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-900 text-sm font-medium hover:bg-blue-800 transition-colors"
        >
          {t('nav.menu')} <ChevronDown size={16} className={`transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
        </button>
      </header>

      {/* Mobile slide-out drawer */}
      {menuOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setMenuOpen(false)} />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] z-50 lg:hidden shadow-2xl">
            {sidebarContent}
          </aside>
        </>
      )}
    </>
  );
}
