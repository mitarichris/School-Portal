import { useState, useEffect, Fragment } from 'react';
import api from '../../api/client';
import { Building2, Plus, Edit2, Trash2, X, ChevronDown, Search } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import type { Department, Course, Teacher } from '../../types';

const NEW_TEACHER = '__new__';

interface TradeFormData {
  name: string;
  code: string;
  level: string;
  description: string;
}

interface CourseFormData {
  name: string;
  code: string;
  description: string;
  credits: string;
  term: string;
  level: string;
  teacherId: string;
  departmentIds: string[];
  newTeacher: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    qualification: string;
  };
}

const emptyTradeForm: TradeFormData = { name: '', code: '', level: '', description: '' };
const emptyCourseForm: CourseFormData = {
  name: '', code: '', description: '', credits: '', term: '', level: '', teacherId: '',
  departmentIds: [],
  newTeacher: { firstName: '', lastName: '', email: '', password: '', qualification: '' },
};

const LEVELS = ['Level 3', 'Level 4', 'Level 5'];
const TRADE_ORDER = ['CSA', 'SWD', 'MUP', 'NIT'];

export default function Departments() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showTradeForm, setShowTradeForm] = useState(false);
  const [tradeEditing, setTradeEditing] = useState<Department | null>(null);
  const [tradeForm, setTradeForm] = useState<TradeFormData>(emptyTradeForm);

  const [showCourseForm, setShowCourseForm] = useState(false);
  const [courseEditing, setCourseEditing] = useState<Course | null>(null);
  const [courseForm, setCourseForm] = useState<CourseFormData>(emptyCourseForm);

  const [expandedLevels, setExpandedLevels] = useState<Set<string>>(() => new Set(LEVELS));
  const [expandedTrades, setExpandedTrades] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');

  const fetchDepartments = async () => {
    const res = await api.get('/departments');
    setDepartments(res.data.departments || []);
  };

  const fetchCourses = async () => {
    const res = await api.get('/courses');
    setCourses(res.data.courses || []);
  };

  const fetchTeachers = async () => {
    const res = await api.get('/teachers');
    setTeachers(res.data.teachers || []);
  };

  useEffect(() => {
    const init = async () => {
      try {
        await Promise.all([fetchDepartments(), fetchCourses(), fetchTeachers()]);
      } catch {
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const toggleLevel = (level: string) => {
    setExpandedLevels((prev) => {
      const next = new Set(prev);
      if (next.has(level)) next.delete(level);
      else next.add(level);
      return next;
    });
  };

  const toggleTradeExpand = (deptId: string) => {
    setExpandedTrades((prev) => {
      const next = new Set(prev);
      if (next.has(deptId)) next.delete(deptId);
      else next.add(deptId);
      return next;
    });
  };

  const openTradeCreate = (level?: string) => {
    setTradeEditing(null);
    setTradeForm({ ...emptyTradeForm, level: level || '' });
    setShowTradeForm(true);
  };

  const openTradeEdit = (d: Department) => {
    setTradeEditing(d);
    setTradeForm({ name: d.name, code: d.code, level: d.level || '', description: d.description || '' });
    setShowTradeForm(true);
  };

  const handleTradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { name: tradeForm.name, code: tradeForm.code, level: tradeForm.level || undefined, description: tradeForm.description || undefined };
      if (tradeEditing) {
        await api.put(`/departments/${tradeEditing.id}`, payload);
      } else {
        await api.post('/departments', payload);
      }
      await fetchDepartments();
      setShowTradeForm(false);
      setTradeEditing(null);
      setTradeForm(emptyTradeForm);
    } catch {
      setError(tradeEditing ? 'Failed to update trade' : 'Failed to create trade');
    }
  };

  const handleTradeDelete = async (id: string) => {
    if (!window.confirm('Delete this trade?')) return;
    try {
      await api.delete(`/departments/${id}`);
      await fetchDepartments();
    } catch {
      setError('Failed to delete trade');
    }
  };

  const openCourseCreate = (level: string, deptId: string) => {
    setCourseEditing(null);
    setCourseForm({ ...emptyCourseForm, level, departmentIds: [deptId] });
    setShowCourseForm(true);
  };

  const openCourseEdit = (course: Course) => {
    setCourseEditing(course);
    const deptIds = Array.isArray(course.departmentIds)
      ? course.departmentIds.map((d: string | Department) => (typeof d === 'object' ? d.id : d))
      : [];
    setCourseForm({
      name: course.name,
      code: course.code,
      description: course.description || '',
      credits: course.credits?.toString() || '',
      term: course.term || '',
      level: course.level || '',
      teacherId: typeof course.teacherId === 'object' && course.teacherId ? course.teacherId.id : (course.teacherId?.toString() || ''),
      departmentIds: deptIds,
      newTeacher: { firstName: '', lastName: '', email: '', password: '', qualification: '' },
    });
    setShowCourseForm(true);
  };

  const toggleCourseTrade = (id: string) => {
    setCourseForm((prev) => ({
      ...prev,
      departmentIds: prev.departmentIds.includes(id)
        ? prev.departmentIds.filter((d) => d !== id)
        : [...prev.departmentIds, id],
    }));
  };

  const handleCourseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = {
        name: courseForm.name,
        code: courseForm.code,
        description: courseForm.description || undefined,
        credits: courseForm.credits ? parseInt(courseForm.credits) : undefined,
        term: courseForm.term || undefined,
        level: courseForm.level || undefined,
        departmentIds: courseForm.departmentIds,
      };
      if (courseForm.teacherId === NEW_TEACHER) {
        payload.newTeacher = {
          firstName: courseForm.newTeacher.firstName,
          lastName: courseForm.newTeacher.lastName,
          email: courseForm.newTeacher.email || undefined,
          password: courseForm.newTeacher.password || undefined,
          qualification: courseForm.newTeacher.qualification || undefined,
        };
      } else {
        payload.teacherId = courseForm.teacherId || undefined;
      }
      if (courseEditing) {
        await api.put(`/courses/${courseEditing.id}`, payload);
      } else {
        await api.post('/courses', payload);
      }
      setShowCourseForm(false);
      await Promise.all([fetchCourses(), fetchTeachers()]);
    } catch (err: unknown) {
      const errData = err as { response?: { data?: { message?: string } } };
      setError(errData?.response?.data?.message || 'Failed to save course');
    }
  };

  const handleCourseDelete = async (id: string) => {
    if (!window.confirm('Delete this course?')) return;
    try {
      await api.delete(`/courses/${id}`);
      await fetchCourses();
    } catch {
      setError('Failed to delete course');
    }
  };

  const courseTeacherName = (course: Course) =>
    course.teacherId && typeof course.teacherId === 'object' && typeof course.teacherId.userId === 'object'
      ? `${course.teacherId.userId.firstName} ${course.teacherId.userId.lastName}`
      : '';

  const coursesForTrade = (deptId: string) =>
    courses.filter((c) => {
      const ids = Array.isArray(c.departmentIds)
        ? c.departmentIds.map((d: string | Department) => typeof d === 'object' ? d.id : d)
        : [];
      return ids.includes(deptId);
    });

  const filteredCourses = (deptCourses: Course[]) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return deptCourses;
    return deptCourses.filter((c) => {
      const { code, name } = (() => {
        const dept = Array.isArray(c.departmentIds) ? (c.departmentIds[0] as Department | undefined) : undefined;
        if (dept && typeof dept === 'object') return { code: dept.code, name: dept.name };
        return { code: '', name: '' };
      })();
      const haystack = `${c.name} ${c.code} ${c.level || ''} ${code || ''} ${name || ''} ${c.term || ''} ${courseTeacherName(c)}`.toLowerCase();
      return haystack.includes(q);
    });
  };

  const deptsByLevel = LEVELS.map((level) => ({
    level,
    trades: departments
      .filter((d) => d.level === level)
      .sort((a, b) => TRADE_ORDER.indexOf(a.code) - TRADE_ORDER.indexOf(b.code)),
  }));

  if (loading) return <div className="p-6 text-slate-500">Loading...</div>;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Building2}
        title="Levels & Trades"
        subtitle="Manage levels, trades, and their courses"
        actions={<></>}
      />

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-red-500 hover:text-red-700 ml-2">&times;</button>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm p-4 flex items-center gap-4">
        <div className="relative flex-1 min-w-0 max-w-xs">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search courses by name, code, teacher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
          />
        </div>
      </div>

      {showTradeForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{tradeEditing ? 'Edit Trade' : 'Add Trade'}</h2>
              <button onClick={() => { setShowTradeForm(false); setTradeEditing(null); }} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleTradeSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Level</label>
                <select required value={tradeForm.level}
                  onChange={(e) => setTradeForm({ ...tradeForm, level: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                  <option value="">-- Select Level --</option>
                  {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                <input type="text" required value={tradeForm.name}
                  onChange={(e) => setTradeForm({ ...tradeForm, name: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Code</label>
                <input type="text" required value={tradeForm.code}
                  onChange={(e) => setTradeForm({ ...tradeForm, code: e.target.value.toUpperCase() })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea value={tradeForm.description} rows={3}
                  onChange={(e) => setTradeForm({ ...tradeForm, description: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setShowTradeForm(false); setTradeEditing(null); }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit"
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">
                  {tradeEditing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCourseForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{courseEditing ? 'Edit Course' : 'Add Course'}</h2>
              <button onClick={() => setShowCourseForm(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCourseSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Course Name *</label>
                <input required value={courseForm.name}
                  onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Course Code *</label>
                <input required value={courseForm.code}
                  onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea value={courseForm.description} rows={3}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Credits</label>
                  <input type="number" min="0" value={courseForm.credits}
                    onChange={(e) => setCourseForm({ ...courseForm, credits: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Term</label>
                  <select value={courseForm.term}
                    onChange={(e) => setCourseForm({ ...courseForm, term: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                    <option value="">-- Select Term --</option>
                    {['Term 1', 'Term 2', 'Term 3'].map((t) => (
                      <option key={t} value={t}>{t.replace('Term ', '')}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Level *</label>
                <select required value={courseForm.level}
                  onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                  <option value="">-- Select Level --</option>
                  {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Teacher *</label>
                <select required value={courseForm.teacherId}
                  onChange={(e) => setCourseForm({ ...courseForm, teacherId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                  <option value="">-- Select Teacher --</option>
                  <option value={NEW_TEACHER}>+ Create new teacher</option>
                  {teachers.map((t) => {
                    const hasCourse = Array.isArray(t.courseIds) && (t.courseIds as Array<string | Course>).some((c) => !!(c && (typeof c === 'object' ? c.id : c)));
                    const isCurrent = courseEditing && courseForm.teacherId === t.id;
                    const taken = hasCourse && !isCurrent;
                    return (
                      <option key={t.id} value={t.id} disabled={taken}>
                        {t.userId && typeof t.userId === 'object' ? `${t.userId.firstName} ${t.userId.lastName}` : t.id}
                        {t.phone ? ` (${t.phone})` : ''}
                        {taken ? ' (has a course)' : ''}
                      </option>
                    );
                  })}
                </select>
                <p className="text-xs text-slate-400 mt-1">Pick an existing teacher without a course, or create a new one.</p>
              </div>
              {courseForm.teacherId === NEW_TEACHER && (
                <div className="space-y-4 rounded-lg border border-sky-200 bg-sky-50/50 p-4">
                  <p className="text-sm font-semibold text-sky-700">New Teacher Details</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">First Name *</label>
                      <input required value={courseForm.newTeacher.firstName}
                        onChange={(e) => setCourseForm({ ...courseForm, newTeacher: { ...courseForm.newTeacher, firstName: e.target.value } })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Last Name *</label>
                      <input required value={courseForm.newTeacher.lastName}
                        onChange={(e) => setCourseForm({ ...courseForm, newTeacher: { ...courseForm.newTeacher, lastName: e.target.value } })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                    <input type="email" value={courseForm.newTeacher.email}
                      onChange={(e) => setCourseForm({ ...courseForm, newTeacher: { ...courseForm.newTeacher, email: e.target.value } })}
                      placeholder="Auto-generated if left blank"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                    <input type="password" value={courseForm.newTeacher.password}
                      onChange={(e) => setCourseForm({ ...courseForm, newTeacher: { ...courseForm.newTeacher, password: e.target.value } })}
                      placeholder="Defaults to password123"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Qualification</label>
                    <input value={courseForm.newTeacher.qualification}
                      onChange={(e) => setCourseForm({ ...courseForm, newTeacher: { ...courseForm.newTeacher, qualification: e.target.value } })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  </div>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Trades</label>
                <div className="space-y-2 max-h-40 overflow-y-auto border border-slate-300 rounded-lg p-3">
                  {departments.filter((d) => d.level === courseForm.level).map((t) => (
                    <label key={t.id} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={courseForm.departmentIds.includes(t.id)}
                        onChange={() => toggleCourseTrade(t.id)}
                        className="rounded border-slate-300 text-sky-600 focus:ring-sky-500" />
                      {t.name}
                    </label>
                  ))}
                  {departments.filter((d) => d.level === courseForm.level).length === 0 && (
                    <p className="text-sm text-slate-400">No trades for this level</p>
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCourseForm(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors disabled:opacity-50">
                  {courseEditing ? 'Update Course' : 'Create Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {deptsByLevel.map(({ level, trades }) => {
          const isOpen = expandedLevels.has(level);
          const levelCourseCount = courses.filter((c) => c.level === level).length;
          return (
            <div key={level} className="bg-white rounded-xl shadow-sm overflow-hidden">
              <button
                onClick={() => toggleLevel(level)}
                className="w-full flex items-center gap-3 px-5 py-3 bg-slate-50 border-b border-slate-200 hover:bg-slate-100 transition-colors"
              >
                <ChevronDown size={18} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                <span className="flex-1 text-left font-semibold text-sm text-slate-700">{level}</span>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-white/70 text-slate-600">
                  {trades.length} trades &middot; {levelCourseCount} courses
                </span>
                <button
                  onClick={(e) => { e.stopPropagation(); openTradeCreate(level); }}
                  className="flex items-center gap-1 px-3 py-1 bg-sky-600 text-white rounded-lg text-xs font-medium hover:bg-sky-700 transition-colors"
                >
                  <Plus size={14} />
                  Add Trade
                </button>
              </button>
              {isOpen && (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="text-left p-3 text-sm font-medium text-slate-500 w-8"></th>
                        <th className="text-left p-3 text-sm font-medium text-slate-500">Code</th>
                        <th className="text-left p-3 text-sm font-medium text-slate-500">Name</th>
                        <th className="text-left p-3 text-sm font-medium text-slate-500">Teachers</th>
                        <th className="text-left p-3 text-sm font-medium text-slate-500">Courses</th>
                        <th className="text-left p-3 text-sm font-medium text-slate-500">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {trades.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-4 text-center text-sm text-slate-500">No trades for this level</td>
                        </tr>
                      ) : trades.map((dept) => {
                        const deptCourses = filteredCourses(coursesForTrade(dept.id));
                        const tradeOpen = expandedTrades.has(dept.id);
                        return (
                          <Fragment key={dept.id}>
                            <tr className="hover:bg-slate-50 cursor-pointer" onClick={() => toggleTradeExpand(dept.id)}>
                              <td className="p-3">
                                <ChevronDown size={16} className={`transition-transform text-slate-400 ${tradeOpen ? 'rotate-180' : ''}`} />
                              </td>
                              <td className="p-3 text-sm font-medium text-slate-900">{dept.code}</td>
                              <td className="p-3 text-sm text-slate-600">{dept.name}</td>
                              <td className="p-3 text-sm text-slate-600">{dept._count?.teachers ?? 0}</td>
                              <td className="p-3 text-sm text-slate-600">{dept._count?.courses ?? 0}</td>
                              <td className="p-3" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center gap-3">
                                  <button onClick={() => openCourseCreate(level, dept.id)}
                                    className="flex items-center gap-1 text-sm text-emerald-600 hover:text-emerald-800 transition-colors">
                                    <Plus size={16} /> Course
                                  </button>
                                  <button onClick={() => openTradeEdit(dept)}
                                    className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors">
                                    <Edit2 size={16} /> Edit
                                  </button>
                                  <button onClick={() => handleTradeDelete(dept.id)}
                                    className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors">
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                            {tradeOpen && (
                              <tr>
                                <td colSpan={6} className="p-0">
                                  <div className="bg-slate-50/50 border-t border-slate-100">
                                    {deptCourses.length === 0 ? (
                                      <p className="px-10 py-3 text-sm text-slate-400">No courses</p>
                                    ) : (
                                      <table className="w-full">
                                        <thead>
                                          <tr>
                                            <th className="text-left pl-14 pr-3 py-2 text-xs font-medium text-slate-400 uppercase">Name</th>
                                            <th className="text-left px-3 py-2 text-xs font-medium text-slate-400 uppercase">Code</th>
                                            <th className="text-left px-3 py-2 text-xs font-medium text-slate-400 uppercase">Teacher</th>
                                            <th className="text-left px-3 py-2 text-xs font-medium text-slate-400 uppercase">Term</th>
                                            <th className="text-left px-3 py-2 text-xs font-medium text-slate-400 uppercase">Actions</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                          {deptCourses.map((course) => (
                                            <tr key={course.id} className="hover:bg-white/60">
                                              <td className="pl-14 pr-3 py-2 text-sm font-medium text-slate-700">{course.name}</td>
                                              <td className="px-3 py-2 text-sm text-slate-500">{course.code}</td>
                                              <td className="px-3 py-2 text-sm text-slate-500">{courseTeacherName(course) || '-'}</td>
                                              <td className="px-3 py-2 text-sm text-slate-500">{course.term || '-'}</td>
                                              <td className="px-3 py-2">
                                                <div className="flex items-center gap-3">
                                                  <button onClick={() => openCourseEdit(course)}
                                                    className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors">
                                                    <Edit2 size={14} /> Edit
                                                  </button>
                                                  <button onClick={() => handleCourseDelete(course.id)}
                                                    className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors">
                                                    <Trash2 size={14} />
                                                  </button>
                                                </div>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
