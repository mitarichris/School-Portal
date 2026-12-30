import { useState, useEffect, Fragment } from 'react';
import api from '../../api/client';
import { UserCheck, Search } from 'lucide-react';
import type { Teacher, Course, Department } from '../../types';
import PageHeader from '../../components/common/PageHeader';
import { useLanguage } from '../../context/LanguageContext';

const LEVEL_ORDER = ['Level 3', 'Level 4', 'Level 5'];
const DEPT_ORDER = ['CSA', 'SWD', 'NIT', 'MUP'];

interface ClassGroup {
  level: string;
  trade: string;
  teachers: Teacher[];
}

const teacherCourseList = (teacher: Teacher): Course[] =>
  Array.isArray(teacher.courseIds)
    ? (teacher.courseIds as Array<string | Course>).filter((c): c is Course => !!(c && typeof c === 'object'))
    : [];

const courseTrade = (course: Course): string => {
  const dept = Array.isArray(course.departmentIds) ? (course.departmentIds[0] as Department | undefined) : undefined;
  if (dept && typeof dept === 'object') return dept.code || dept.name;
  return 'Unassigned';
};

const groupTeachersByClass = (teachers: Teacher[]): ClassGroup[] => {
  const map = new Map<string, ClassGroup>();
  for (const teacher of teachers) {
    const courses = teacherCourseList(teacher);
    let trade = 'Unassigned';
    if (teacher.departmentId && typeof teacher.departmentId === 'object') {
      trade = (teacher.departmentId as Department).code || (teacher.departmentId as Department).name || 'Unassigned';
    } else if (courses.length > 0) {
      trade = courseTrade(courses[0]);
    }
    const level = courses.length > 0 ? (courses[0].level || 'Unassigned') : 'Unassigned';
    const key = `${level}::${trade}`;
    const group = map.get(key) || { level, trade, teachers: [] };
    if (!group.teachers.some((t) => t.id === teacher.id)) group.teachers.push(teacher);
    map.set(key, group);
  }
  return Array.from(map.values()).sort((a, b) => {
    const li = LEVEL_ORDER.indexOf(a.level);
    const lj = LEVEL_ORDER.indexOf(b.level);
    if (li !== lj) return (li === -1 ? 99 : li) - (lj === -1 ? 99 : lj);
    const ti = DEPT_ORDER.indexOf(a.trade);
    const tj = DEPT_ORDER.indexOf(b.trade);
    if (ti !== tj) return (ti === -1 ? 99 : ti) - (tj === -1 ? 99 : tj);
    return a.trade.localeCompare(b.trade);
  });
};

export default function Teachers({ embedded = false }: { embedded?: boolean }) {
  const { t } = useLanguage();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/teachers');
        if (!cancelled) setTeachers(res.data.teachers || []);
      } catch {
        if (!cancelled) setError('Failed to load teachers');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const teacherName = (teach: Teacher) =>
    teach.userId && typeof teach.userId === 'object' ? `${teach.userId.firstName} ${teach.userId.lastName}` : '-';

  const matchesSearch = (teacher: Teacher) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    const userObj = teacher.userId && typeof teacher.userId === 'object' ? teacher.userId : null;
    const name = userObj ? `${userObj.firstName} ${userObj.lastName}`.toLowerCase() : '';
    const email = (userObj?.email || '').toLowerCase();
    const qual = (teacher.qualification || '').toLowerCase();
    const courses = teacherCourseList(teacher).map((c) => `${c.code || ''} ${c.name || ''}`).join(' ').toLowerCase();
    return name.includes(q) || email.includes(q) || qual.includes(q) || courses.includes(q);
  };

  if (loading) return <div className="p-6 text-slate-500">{t('common.loading')}</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const allGroups = groupTeachersByClass(teachers);
  const selectedKey = selectedClass || (allGroups[0] ? `${allGroups[0].level}::${allGroups[0].trade}` : 'all');

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader icon={UserCheck} title={t('nav.teachers')} subtitle={t('dashboard.overview')} compact={embedded} />

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm p-3 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={t('teachers.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
          />
        </div>
        <select
          value={selectedKey}
          onChange={(e) => setSelectedClass(e.target.value === 'all' ? '' : e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 outline-none"
        >
          <option value="all">{t('students.allClasses')} ({teachers.length})</option>
          {allGroups.map((g) => (
            <option key={`${g.level}::${g.trade}`} value={`${g.level}::${g.trade}`}>
              {g.level === 'Unassigned' && g.trade === 'Unassigned' ? 'Unassigned' : `${g.level} ${g.trade}`} ({g.teachers.length})
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500">{t('reportCards.student')}</th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500 hidden sm:table-cell">{t('auth.email')}</th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500 hidden md:table-cell">{t('students.trade')}</th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500 hidden lg:table-cell">{t('students.level')}</th>
                <th className="text-left p-3 sm:p-4 text-sm font-medium text-slate-500 hidden lg:table-cell">{t('nav.courses')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(() => {
                const filteredGroups = (selectedKey === 'all'
                  ? allGroups
                  : allGroups.filter((g) => `${g.level}::${g.trade}` === selectedKey)
                )
                  .map((g) => ({ ...g, teachers: g.teachers.filter(matchesSearch) }))
                  .filter((g) => g.teachers.length > 0);
                if (filteredGroups.length === 0) {
                  return (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-sm text-slate-500">{t('reportCards.noStudents')}</td>
                    </tr>
                  );
                }
                return filteredGroups.map((group) => (
                  <Fragment key={`${group.level}::${group.trade}`}>
                    <tr className="bg-slate-100">
                      <td colSpan={5} className="px-3 sm:px-4 py-2.5 text-sm font-semibold text-slate-700">
                        {group.level === 'Unassigned' && group.trade === 'Unassigned' ? 'Unassigned' : `${group.level} ${group.trade}`} {t('nav.teachers')} ({group.teachers.length})
                      </td>
                    </tr>
                    {group.teachers.map((teacher) => (
                      <tr key={teacher.id} className="hover:bg-slate-50">
                        <td className="p-3 sm:p-4 text-sm font-medium text-slate-900">{teacherName(teacher)}</td>
                        <td className="p-3 sm:p-4 text-sm text-slate-600 hidden sm:table-cell">
                          {teacher.userId && typeof teacher.userId === 'object' ? teacher.userId.email : '-'}
                        </td>
                        <td className="p-3 sm:p-4 text-sm text-slate-600 hidden md:table-cell">{group.trade}</td>
                        <td className="p-3 sm:p-4 text-sm text-slate-600 hidden lg:table-cell">{group.level}</td>
                        <td className="p-3 sm:p-4 text-sm text-slate-600 hidden lg:table-cell">
                          {teacherCourseList(teacher)
                            .filter((c) => c.level === group.level && courseTrade(c) === group.trade)
                            .map((c) => (c.code ? `${c.code} - ${c.name}` : c.name))
                            .join(', ') || '-'}
                        </td>
                      </tr>
                    ))}
                  </Fragment>
                ));
              })()}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
