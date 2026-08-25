import { useState, useEffect, Fragment } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../api/client';
import {
  Users as UsersIcon, Search, Edit2, Trash2, X, Plus, ChevronDown,
  ShieldCheck, ShieldAlert, UserCheck, GraduationCap, BookOpenCheck,
  Eye, BarChart3, AlertTriangle, FileText, CalendarCheck,
} from 'lucide-react';
import type { User, Student, Teacher, Course, Parent, Department, Mark, Discipline, Attendance, StudentResult } from '../../types';
import PasswordInput from '../../components/common/PasswordInput';
import PageHeader from '../../components/common/PageHeader';
import { departmentOf } from '../../utils/groupStudents';
import { competencyMeta } from '../../utils/competency';

const ROLE_LABELS: Record<User['role'], string> = {
  ADMIN: 'Admin',
  TEACHER: 'Teacher',
  STUDENT: 'Student',
  PARENT: 'Parent',
  DOS: 'Dean of Studies',
  DOD: 'Dean of Discipline',
  BURSAR: 'School Bursar',
};

const ROLE_ORDER: User['role'][] = ['ADMIN', 'DOS', 'DOD', 'BURSAR', 'TEACHER', 'STUDENT', 'PARENT'];

const ROLE_STYLE: Record<User['role'], { icon: React.ReactNode; badge: string; header: string }> = {
  ADMIN: { icon: <ShieldCheck size={18} />, badge: 'bg-purple-100 text-purple-700', header: 'bg-purple-50 text-purple-800 border-purple-200' },
  DOS: { icon: <BookOpenCheck size={18} />, badge: 'bg-cyan-100 text-cyan-700', header: 'bg-cyan-50 text-cyan-800 border-cyan-200' },
  DOD: { icon: <ShieldAlert size={18} />, badge: 'bg-rose-100 text-rose-700', header: 'bg-rose-50 text-rose-800 border-rose-200' },
  BURSAR: { icon: <UsersIcon size={18} />, badge: 'bg-teal-100 text-teal-700', header: 'bg-teal-50 text-teal-800 border-teal-200' },
  TEACHER: { icon: <UserCheck size={18} />, badge: 'bg-blue-100 text-blue-700', header: 'bg-blue-50 text-blue-800 border-blue-200' },
  STUDENT: { icon: <GraduationCap size={18} />, badge: 'bg-emerald-100 text-emerald-700', header: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  PARENT: { icon: <UsersIcon size={18} />, badge: 'bg-amber-100 text-amber-700', header: 'bg-amber-50 text-amber-800 border-amber-200' },
};

const LEVEL_ORDER = ['Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5'];
const TRADE_ORDER = ['SWD', 'NIT', 'MUP', 'CSA'];

interface StudentDetail {
  results: StudentResult[];
  marks: Mark[];
  discipline: Discipline[];
  disciplineRemaining?: number;
  attendance: Attendance[];
}

interface StudentFormData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  departmentId: string;
  level: string;
  parentMode: 'existing' | 'new';
  parentId: string;
  parentFirstName: string;
  parentLastName: string;
  parentEmail: string;
  parentPhone: string;
  parentPassword: string;
  gender: string;
  dateOfBirth: string;
  address: string;
}

const emptyStudentForm: StudentFormData = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  departmentId: '',
  level: '',
  parentMode: 'existing',
  parentId: '',
  parentFirstName: '',
  parentLastName: '',
  parentEmail: '',
  parentPhone: '',
  parentPassword: '',
  gender: '',
  dateOfBirth: '',
  address: '',
};

export default function Users() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const roleParam = searchParams.get('role');
  const roleFilter = roleParam && ROLE_ORDER.includes(roleParam as User['role']) ? roleParam : 'ALL';
  const setRoleFilter = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'ALL') next.delete('role');
    else next.set('role', value);
    setSearchParams(next, { replace: true });
  };
  const [searchTerm, setSearchTerm] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [editing, setEditing] = useState<User | null>(null);
  const [editForm, setEditForm] = useState({ firstName: '', lastName: '', email: '', role: '' as User['role'] });
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ firstName: '', lastName: '', email: '', password: '', role: '' as User['role'] });
  const [viewing, setViewing] = useState<Student | null>(null);
  const [detail, setDetail] = useState<StudentDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [activeTab, setActiveTab] = useState<'grades' | 'discipline' | 'attendance'>('grades');

  const [trades, setTrades] = useState<Department[]>([]);
  const [parents, setParents] = useState<Parent[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [studentForm, setStudentForm] = useState<StudentFormData>(emptyStudentForm);
  const [selectedClass, setSelectedClass] = useState('');
  const [studentSearch, setStudentSearch] = useState('');

  const [courses, setCourses] = useState<Course[]>([]);
  const [showTeacherForm, setShowTeacherForm] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [teacherForm, setTeacherForm] = useState({ firstName: '', lastName: '', email: '', password: '', qualification: '', phone: '', address: '', hireDate: '', departmentId: '', courseIds: [] as string[], newCourseMode: false, ncName: '', ncCode: '', ncLevel: '', ncTrade: '' });
  const [teacherSelectedClass, setTeacherSelectedClass] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');

  const [showParentForm, setShowParentForm] = useState(false);
  const [editingParent, setEditingParent] = useState<Parent | null>(null);
  const [parentForm, setParentForm] = useState({
    firstName: '', lastName: '', email: '', password: '', phone: '', address: '',
    childMode: 'new' as 'existing' | 'new',
    childrenIds: [] as string[],
    studentFirstName: '', studentLastName: '', studentEmail: '', studentPassword: '',
    studentLevel: '', studentDepartmentId: '', studentGender: '', studentDateOfBirth: '', studentAddress: '',
  });
  const [parentSelectedClass, setParentSelectedClass] = useState('');
  const [parentSearch, setParentSearch] = useState('');
  const [parentStudentSearch, setParentStudentSearch] = useState('');
  const [showParentStudentDropdown, setShowParentStudentDropdown] = useState(false);
  const [parentFormLevel, setParentFormLevel] = useState('');
  const [parentFormTrade, setParentFormTrade] = useState('');

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data.users || []);
    } catch {
      setError('Failed to load users');
    }
  };

  const fetchTrades = async () => {
    try {
      const res = await api.get('/departments');
      setTrades(res.data.departments || []);
    } catch { /* fetch failed silently */ }
  };

  const fetchParents = async () => {
    try {
      const res = await api.get('/parents');
      setParents(res.data.parents || []);
    } catch { /* fetch failed silently */ }
  };

  const fetchCourses = async () => {
    try {
      const res = await api.get('/courses');
      setCourses(res.data.courses || []);
    } catch { /* courses fetch failed silently */ }
  };

  const fetchStudents = async () => {
    try {
      const res = await api.get('/students');
      setStudents(res.data.students || []);
    } catch { /* students fetch failed silently */ }
  };

  useEffect(() => {
    const init = async () => {
      await Promise.all([fetchUsers(), fetchTrades(), fetchParents(), fetchCourses(), fetchStudents()]);
      setLoading(false);
    };
    init();
  }, []);

  const toggleGroup = (role: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(role)) next.delete(role);
      else next.add(role);
      return next;
    });
  };

  const openEdit = (user: User) => {
    setEditing(user);
    setEditForm({ firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await api.put(`/users/${editing.id}`, editForm);
      await fetchUsers();
      setEditing(null);
    } catch (err: unknown) {
      const res = err as { response?: { data?: { message?: string } } };
      setError(res?.response?.data?.message || 'Failed to update user');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/users', createForm);
      await fetchUsers();
      setShowCreate(false);
      setCreateForm({ firstName: '', lastName: '', email: '', password: '', role: '' as User['role'] });
    } catch (err: unknown) {
      const res = err as { response?: { data?: { message?: string } } };
      setError(res?.response?.data?.message || 'Failed to create user');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Permanently delete this user? This cannot be undone.')) return;
    try {
      await api.delete(`/users/${id}`);
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch {
      setError('Failed to delete user');
    }
  };

  const openStudentCreate = () => {
    setEditingStudent(null);
    setStudentForm(emptyStudentForm);
    setShowStudentForm(true);
  };

  const openStudentEdit = (student: Student, user?: User) => {
    setEditingStudent(student);
    const stuUser = student.userId && typeof student.userId === 'object' ? student.userId : null;
    const firstName = user?.firstName || stuUser?.firstName || '';
    const lastName = user?.lastName || stuUser?.lastName || '';
    const email = user?.email || stuUser?.email || '';
    setStudentForm({
      firstName,
      lastName,
      email,
      password: '',
      departmentId: typeof student.departmentId === 'object' && student.departmentId ? student.departmentId.id : (student.departmentId?.toString() || ''),
      level: student.level || '',
      parentMode: 'existing',
      parentId: student.parentId && typeof student.parentId === 'object' ? student.parentId.id : (student.parentId?.toString() || ''),
      parentFirstName: '',
      parentLastName: '',
      parentEmail: '',
      parentPhone: '',
      parentPassword: '',
      gender: student.gender || '',
      dateOfBirth: student.dateOfBirth ? student.dateOfBirth.slice(0, 10) : '',
      address: student.address || '',
    });
    setShowStudentForm(true);
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = {
        departmentId: studentForm.departmentId,
        level: studentForm.level,
        gender: studentForm.gender || undefined,
        dateOfBirth: studentForm.dateOfBirth || undefined,
        address: studentForm.address || undefined,
      };
      if (editingStudent) {
        const studentId = editingStudent.id;
        payload.firstName = studentForm.firstName || undefined;
        payload.lastName = studentForm.lastName || undefined;
        payload.email = studentForm.email || undefined;
        if (studentForm.parentId) payload.parentId = studentForm.parentId;
        await api.put(`/students/${studentId}`, payload);
      } else {
        payload.firstName = studentForm.firstName;
        payload.lastName = studentForm.lastName;
        payload.email = studentForm.email || undefined;
        payload.password = studentForm.password || undefined;
        if (studentForm.parentMode === 'existing') {
          payload.parentId = studentForm.parentId;
        } else {
          payload.parentFirstName = studentForm.parentFirstName;
          payload.parentLastName = studentForm.parentLastName;
          payload.parentEmail = studentForm.parentEmail || undefined;
          payload.parentPhone = studentForm.parentPhone || undefined;
          payload.parentPassword = studentForm.parentPassword || undefined;
        }
        await api.post('/students', payload);
      }
      await fetchUsers();
      setShowStudentForm(false);
      setEditingStudent(null);
      setStudentForm(emptyStudentForm);
    } catch {
      setError(editingStudent ? 'Failed to update student' : 'Failed to create student');
    }
  };

  const teacherCourseList = (teacher: Teacher): Course[] =>
    Array.isArray(teacher.courseIds)
      ? (teacher.courseIds as Array<string | Course>).filter((c): c is Course => !!(c && typeof c === 'object'))
      : [];

  const openTeacherCreate = () => {
    setEditingTeacher(null);
    setTeacherForm({ firstName: '', lastName: '', email: '', password: '', qualification: '', phone: '', address: '', hireDate: '', departmentId: '', courseIds: [], newCourseMode: false, ncName: '', ncCode: '', ncLevel: '', ncTrade: '' });
    setShowTeacherForm(true);
  };

  const openTeacherEdit = (teacher: Teacher, user?: User) => {
    setEditingTeacher(teacher);
    const tUser = teacher.userId && typeof teacher.userId === 'object' ? teacher.userId : null;
    const firstName = user?.firstName || tUser?.firstName || '';
    const lastName = user?.lastName || tUser?.lastName || '';
    const email = user?.email || tUser?.email || '';
    const courseIds: string[] = [];
    if (teacher.courseIds) {
      (Array.isArray(teacher.courseIds) ? teacher.courseIds : []).forEach((c: string | Course) => {
        if (c && typeof c === 'object') courseIds.push(c.id);
        else if (typeof c === 'string') courseIds.push(c);
      });
    }
    setTeacherForm({
      firstName, lastName, email, password: '',
      qualification: teacher.qualification || '',
      phone: teacher.phone || '',
      address: teacher.address || '',
      hireDate: teacher.hireDate ? teacher.hireDate.slice(0, 10) : '',
      departmentId: teacher.departmentId && typeof teacher.departmentId === 'object'
        ? (teacher.departmentId as Department).id || ''
        : (teacher.departmentId as string) || '',
      courseIds,
      newCourseMode: false, ncName: '', ncCode: '', ncLevel: '', ncTrade: '',
    });
    setShowTeacherForm(true);
  };

  const handleTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = {
        qualification: teacherForm.qualification || undefined,
        phone: teacherForm.phone || undefined,
        address: teacherForm.address || undefined,
        hireDate: teacherForm.hireDate || undefined,
        departmentId: teacherForm.departmentId || undefined,
      };
      if (!editingTeacher && teacherForm.newCourseMode) {
        payload.courseIds = [];
        payload.newCourse = {
          name: teacherForm.ncName,
          code: teacherForm.ncCode,
          level: teacherForm.ncLevel || undefined,
          departmentId: teacherForm.ncTrade || undefined,
        };
      } else {
        payload.courseIds = teacherForm.courseIds;
      }
      if (editingTeacher) {
        const teacherId = editingTeacher.id;
        payload.firstName = teacherForm.firstName || undefined;
        payload.lastName = teacherForm.lastName || undefined;
        await api.put(`/teachers/${teacherId}`, payload);
      } else {
        payload.firstName = teacherForm.firstName;
        payload.lastName = teacherForm.lastName;
        payload.email = teacherForm.email || undefined;
        payload.password = teacherForm.password || undefined;
        await api.post('/teachers', payload);
      }
      await fetchUsers();
      setShowTeacherForm(false);
      setEditingTeacher(null);
      setTeacherForm({ firstName: '', lastName: '', email: '', password: '', qualification: '', phone: '', address: '', hireDate: '', departmentId: '', courseIds: [], newCourseMode: false, ncName: '', ncCode: '', ncLevel: '', ncTrade: '' });
    } catch {
      setError(editingTeacher ? 'Failed to update teacher' : 'Failed to create teacher');
    }
  };

  const teacherDataFor = (u: User) => {
    const teacher = u.teacher && typeof u.teacher === 'object' ? u.teacher : null;
    const tCourses = teacher ? teacherCourseList(teacher) : [];
    const qualification = teacher?.qualification || '-';
    return { teacher, tCourses, qualification };
  };

  const openParentCreate = () => {
    setEditingParent(null);
    setParentForm({
      firstName: '', lastName: '', email: '', password: '', phone: '', address: '',
      childMode: 'new',
      childrenIds: [],
      studentFirstName: '', studentLastName: '', studentEmail: '', studentPassword: '',
      studentLevel: '', studentDepartmentId: '', studentGender: '', studentDateOfBirth: '', studentAddress: '',
    });
    setParentFormLevel('');
    setParentFormTrade('');
    setShowParentForm(true);
  };

  const openParentEdit = (parent: Parent, user?: User) => {
    setEditingParent(parent);
    const userObj = parent.userId && typeof parent.userId === 'object' ? parent.userId : null;
    const childrenIds: string[] = [];
    if (parent.children) {
      parent.children.forEach((c: Student) => {
        if (c && typeof c === 'object') childrenIds.push(c.id);
      });
    }
    setParentForm({
      firstName: userObj?.firstName || user?.firstName || '',
      lastName: userObj?.lastName || user?.lastName || '',
      email: userObj?.email || user?.email || '',
      password: '',
      phone: parent.phone || '',
      address: parent.address || '',
      childMode: 'existing',
      childrenIds,
      studentFirstName: '', studentLastName: '', studentEmail: '', studentPassword: '',
      studentLevel: '', studentDepartmentId: '', studentGender: '', studentDateOfBirth: '', studentAddress: '',
    });
    setParentFormLevel('');
    setParentFormTrade('');
    setShowParentForm(true);
  };

  const handleParentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const creatingNewStudent = !editingParent && parentForm.childMode === 'new';
    if (!creatingNewStudent && (parentForm.childrenIds.length < 1 || parentForm.childrenIds.length > 2)) {
      setError('A parent must have 1 or 2 children');
      return;
    }
    if (creatingNewStudent && (!parentForm.studentFirstName || !parentForm.studentLastName || !parentForm.studentLevel || !parentForm.studentDepartmentId)) {
      setError('Student first name, last name, level and trade are required');
      return;
    }
    try {
      const payload: Record<string, unknown> = {
        phone: parentForm.phone || undefined,
        address: parentForm.address || undefined,
      };
      if (editingParent) {
        const parentId = editingParent.id;
        payload.firstName = parentForm.firstName || undefined;
        payload.lastName = parentForm.lastName || undefined;
        payload.childrenIds = parentForm.childrenIds;
        await api.put(`/parents/${parentId}`, payload);
      } else {
        payload.firstName = parentForm.firstName;
        payload.lastName = parentForm.lastName;
        payload.email = parentForm.email || undefined;
        payload.password = parentForm.password || undefined;
        if (creatingNewStudent) {
          payload.newStudent = {
            firstName: parentForm.studentFirstName,
            lastName: parentForm.studentLastName,
            email: parentForm.studentEmail || undefined,
            password: parentForm.studentPassword || undefined,
            level: parentForm.studentLevel,
            departmentId: parentForm.studentDepartmentId,
            gender: parentForm.studentGender || undefined,
            dateOfBirth: parentForm.studentDateOfBirth || undefined,
            address: parentForm.studentAddress || undefined,
          };
        } else {
          payload.childrenIds = parentForm.childrenIds;
        }
        await api.post('/parents', payload);
      }
      await fetchUsers();
      await fetchParents();
      await fetchStudents();
      setShowParentForm(false);
      setEditingParent(null);
      setParentForm({
        firstName: '', lastName: '', email: '', password: '', phone: '', address: '',
        childMode: 'new',
        childrenIds: [],
        studentFirstName: '', studentLastName: '', studentEmail: '', studentPassword: '',
        studentLevel: '', studentDepartmentId: '', studentGender: '', studentDateOfBirth: '', studentAddress: '',
      });
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || (editingParent ? 'Failed to update parent' : 'Failed to create parent'));
    }
  };

  const handleParentDelete = async (id: string) => {
    if (!window.confirm('Delete this parent?')) return;
    try {
      await api.delete(`/parents/${id}`);
      await fetchUsers();
      await fetchParents();
    } catch {
      setError('Failed to delete parent');
    }
  };

  const parentStudentName = (id: string) => {
    const s = students.find((st) => st.id === id);
    if (!s) return id;
    return s.userId && typeof s.userId === 'object'
      ? `${s.userId.firstName} ${s.userId.lastName}`
      : id;
  };

  const parentFormAvailableTrades = parentFormLevel
    ? trades.filter((t) => t.level === parentFormLevel)
    : trades;

  const availableLevels = LEVEL_ORDER.filter((l) => trades.some((t) => t.level === l));

  const filteredParentStudents = students.filter((s) => {
    if (parentForm.childrenIds.includes(s.id)) return false;
    if (parentFormLevel && s.level !== parentFormLevel) return false;
    if (parentFormTrade) {
      const deptId = s.departmentId && typeof s.departmentId === 'object'
        ? (s.departmentId as Department).id
        : s.departmentId;
      if (deptId !== parentFormTrade) return false;
    }
    const name = s.userId && typeof s.userId === 'object'
      ? `${s.userId.firstName} ${s.userId.lastName}`.toLowerCase()
      : '';
    return name.includes(parentStudentSearch.toLowerCase());
  });

  const parentChildClassKey = (c: Student) => {
    const level = c.level || 'Unassigned';
    const dept = c.departmentId && typeof c.departmentId === 'object' ? c.departmentId : null;
    const trade = dept ? dept.code || dept.name : 'Unassigned';
    return `${level}::${trade}`;
  };

  const parentInClass = (parent: Parent, key: string) =>
    (parent.children || []).some((c) => parentChildClassKey(c) === key);

  const parentMatchesSearch = (parent: Parent) => {
    const q = parentSearch.trim().toLowerCase();
    if (!q) return true;
    const userObj = parent.userId && typeof parent.userId === 'object' ? parent.userId : null;
    const name = userObj ? `${userObj.firstName} ${userObj.lastName}`.toLowerCase() : '';
    const email = (userObj?.email || '').toLowerCase();
    const phone = (parent.phone || '').toLowerCase();
    const childrenNames = (parent.children || []).map((c) =>
      c.userId && typeof c.userId === 'object' ? `${c.userId.firstName} ${c.userId.lastName}` : ''
    ).join(' ').toLowerCase();
    return name.includes(q) || email.includes(q) || phone.includes(q) || childrenNames.includes(q);
  };

  const allParentUsers = users.filter((u) => u.role === 'PARENT');
  const parentClassKeys = Array.from(new Set(allParentUsers.flatMap((u) => {
    const p = u.parent;
    return (p?.children || []).map((c: Student) => parentChildClassKey(c));
  }))).sort((a, b) => {
    const [al, at] = a.split('::');
    const [bl, bt] = b.split('::');
    const li = LEVEL_ORDER.indexOf(al);
    const lj = LEVEL_ORDER.indexOf(bl);
    if (li !== lj) return (li === -1 ? 99 : li) - (lj === -1 ? 99 : lj);
    const ti = TRADE_ORDER.indexOf(at);
    const tj = TRADE_ORDER.indexOf(bt);
    if (ti !== tj) return (ti === -1 ? 99 : ti) - (tj === -1 ? 99 : tj);
    return a.localeCompare(b);
  });

  const filteredParentUsers = allParentUsers.filter((u) => {
    const parent = u.parent;
    if (!parent) return false;
    const matchesClass = !parentSelectedClass || parentSelectedClass === 'all' || parentInClass(parent, parentSelectedClass);
    const matchesSearch = parentMatchesSearch(parent);
    return matchesClass && matchesSearch;
  });

  const openView = async (student: Student) => {
    setViewing(student);
    setActiveTab('grades');
    setDetailError('');
    setDetailLoading(true);
    setDetail(null);
    const studentId = student.id || (student as any)._id as string;
    try {
      const res = await api.get(`/students/${studentId}`);
      const st = res.data.student || {};
      setDetail({
        results: st.results || [],
        marks: st.marks || [],
        discipline: st.discipline || [],
        disciplineRemaining: st.disciplineRemaining,
        attendance: st.attendance || [],
      });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to load student details';
      setDetailError(msg);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeView = () => {
    setViewing(null);
    setDetail(null);
    setDetailError('');
  };

  if (loading) return <div className="p-6 text-slate-500">Loading users...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const filtered = users
    .filter((u) => roleFilter === 'ALL' || u.role === roleFilter)
    .filter((u) => {
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      return (
        u.firstName.toLowerCase().includes(term) ||
        u.lastName.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term)
      );
    });

  const groups = ROLE_ORDER
    .map((role) => ({ role, label: ROLE_LABELS[role], users: filtered.filter((u) => u.role === role) }))
    .filter((g) => g.users.length > 0);

  const hasBursar = users.some((u) => u.role === 'BURSAR');
  const selectableRoles = (editingRole?: User['role']) =>
    ROLE_ORDER.filter((r) => r !== 'BURSAR' || !hasBursar || editingRole === 'BURSAR');

  const renderUserRow = (user: User) => (
    <tr key={user.id} className="hover:bg-slate-50">
      <td className="p-3 text-sm font-medium text-slate-900">{user.firstName} {user.lastName}</td>
      <td className="p-3 text-sm text-slate-600">{user.email}</td>
      <td className="p-3 text-sm text-slate-600">{user.phone || '-'}</td>
      <td className="p-3">
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
          Active
        </span>
      </td>
      <td className="p-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => openEdit(user)}
            className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors"
          >
            <Edit2 size={16} />
            Edit
          </button>
          <button
            onClick={() => handleDelete(user.id)}
            className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors"
          >
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </td>
    </tr>
  );

  const nameOfUser = (u: User) => `${u.firstName} ${u.lastName}`;

  const studentDataFor = (u: User) => {
    const stu = u.student && typeof u.student === 'object' ? u.student : null;
    const dept = stu ? departmentOf(stu) : null;
    const level = stu?.level || 'Unassigned';
    const trade = dept?.code || dept?.name || 'Unassigned';
    const parentUser = stu?.parentId && typeof stu.parentId === 'object' && typeof stu.parentId.userId === 'object'
      ? `${stu.parentId.userId.firstName} ${stu.parentId.userId.lastName}`
      : '-';
    return { stu, dept, level, trade, parentUser };
  };

  const studentUsers = filtered.filter((u) => u.role === 'STUDENT');
  const filteredBySearch = studentSearch.trim()
    ? studentUsers.filter((u) => {
        const term = studentSearch.toLowerCase();
        return (
          u.firstName.toLowerCase().includes(term) ||
          u.lastName.toLowerCase().includes(term) ||
          u.email.toLowerCase().includes(term)
        );
      })
    : studentUsers;

  const buildStudentGroups = (users: User[]): { key: string; label: string; level: string; trade: string; users: User[] }[] => {
    const map = new Map<string, { key: string; label: string; level: string; trade: string; users: User[] }>();
    for (const u of users) {
      const { level, trade } = studentDataFor(u);
      const key = `${level}::${trade}`;
      const group = map.get(key) || { key, label: `${level} ${trade}`, level, trade, users: [] };
      group.users.push(u);
      map.set(key, group);
    }
    return Array.from(map.values()).sort((a, b) => {
      const li = LEVEL_ORDER.indexOf(a.level);
      const lj = LEVEL_ORDER.indexOf(b.level);
      if (li !== lj) return (li === -1 ? 99 : li) - (lj === -1 ? 99 : lj);
      const ti = TRADE_ORDER.indexOf(a.trade);
      const tj = TRADE_ORDER.indexOf(b.trade);
      if (ti !== tj) return (ti === -1 ? 99 : ti) - (tj === -1 ? 99 : tj);
      return a.label.localeCompare(b.label);
    });
  };

  const allStudentGroups = buildStudentGroups(studentUsers);
  const filteredStudentGroups = selectedClass && selectedClass !== 'all'
    ? allStudentGroups.filter((g) => g.key === selectedClass)
    : allStudentGroups;

  const filteredStudentUsersForClass = selectedClass && selectedClass !== 'all'
    ? filteredBySearch.filter((u) => {
        const { level, trade } = studentDataFor(u);
        return `${level}::${trade}` === selectedClass;
      })
    : filteredBySearch;

  const teacherUsers = filtered.filter((u) => u.role === 'TEACHER');

  const buildTeacherGroups = (users: User[]): { key: string; label: string; level: string; trade: string; users: User[] }[] => {
    const map = new Map<string, { key: string; label: string; level: string; trade: string; users: User[] }>();
    for (const u of users) {
      const teacher = u.teacher && typeof u.teacher === 'object' ? u.teacher as Teacher : null;
      const { tCourses } = teacherDataFor(u);
      let trade = 'Unassigned';
      if (teacher?.departmentId && typeof teacher.departmentId === 'object') {
        trade = (teacher.departmentId as Department).code || (teacher.departmentId as Department).name || 'Unassigned';
      } else if (teacher?.courseIds && (teacher.courseIds as Course[]).length > 0) {
        const firstCourse = (teacher.courseIds as Course[])[0];
        const deptArr = Array.isArray(firstCourse.departmentIds) ? firstCourse.departmentIds : [];
        const dept = deptArr[0] as Department | undefined;
        trade = dept && typeof dept === 'object' ? dept.code || dept.name : 'Unassigned';
      }
      const level = tCourses.length > 0 ? (tCourses[0].level || 'Unassigned') : 'Unassigned';
      const key = `${level}::${trade}`;
      const group = map.get(key) || { key, label: level === 'Unassigned' && trade === 'Unassigned' ? 'Unassigned' : `${level} ${trade}`, level, trade, users: [] };
      group.users.push(u);
      map.set(key, group);
    }
    return Array.from(map.values()).sort((a, b) => {
      const li = LEVEL_ORDER.indexOf(a.level);
      const lj = LEVEL_ORDER.indexOf(b.level);
      if (li !== lj) return (li === -1 ? 99 : li) - (lj === -1 ? 99 : lj);
      const ti = TRADE_ORDER.indexOf(a.trade);
      const tj = TRADE_ORDER.indexOf(b.trade);
      if (ti !== tj) return (ti === -1 ? 99 : ti) - (tj === -1 ? 99 : tj);
      return a.label.localeCompare(b.label);
    });
  };

  const allTeacherGroups = buildTeacherGroups(teacherUsers);
  const filteredTeacherGroups = teacherSelectedClass && teacherSelectedClass !== 'all'
    ? allTeacherGroups.filter((g) => g.key === teacherSelectedClass)
    : allTeacherGroups;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={UsersIcon}
        title="Users"
        subtitle="Manage staff, student & parent accounts"
        actions={<div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-500">{users.length} total</span>
          <button onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">
            <Plus size={18} />
            Add User
          </button>
        </div>}
      />

      <div className="bg-white rounded-xl shadow-sm p-4 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="relative flex-1 min-w-0 sm:min-w-[220px] sm:max-w-xs">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 outline-none"
        >
          <option value="ALL">All Roles</option>
          {ROLE_ORDER.map((r) => (
            <option key={r} value={r}>{ROLE_LABELS[r]} ({users.filter((u) => u.role === r).length})</option>
          ))}
        </select>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Add User</h2>
              <button onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">First Name</label>
                  <input type="text" required value={createForm.firstName}
                    onChange={(e) => setCreateForm({ ...createForm, firstName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Last Name</label>
                  <input type="text" required value={createForm.lastName}
                    onChange={(e) => setCreateForm({ ...createForm, lastName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input type="email" required value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                <PasswordInput value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
                <select required value={createForm.role}
                  onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as User['role'] })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                  <option value="">-- Select Role --</option>
                  {selectableRoles().map((r) => (
                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreate(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors">
                  Cancel
                </button>
                <button type="submit"
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Edit User</h2>
              <button onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpdate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">First Name</label>
                <input
                  type="text" required
                  value={editForm.firstName}
                  onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Last Name</label>
                <input
                  type="text" required
                  value={editForm.lastName}
                  onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email" required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
                <select
                  value={editForm.role}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value as User['role'] })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {selectableRoles(editing?.role).map((r) => (
                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setEditing(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors">
                  Cancel
                </button>
                <button type="submit"
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showStudentForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editingStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button onClick={() => { setShowStudentForm(false); setEditingStudent(null); }} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleStudentSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">First Name</label>
                  <input type="text" required value={studentForm.firstName}
                    onChange={(e) => setStudentForm({ ...studentForm, firstName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Last Name</label>
                  <input type="text" required value={studentForm.lastName}
                    onChange={(e) => setStudentForm({ ...studentForm, lastName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Trade</label>
                <select required={!editingStudent} value={studentForm.departmentId}
                  onChange={(e) => setStudentForm({ ...studentForm, departmentId: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                  <option value="">Select trade</option>
                  {trades.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Level</label>
                <select required={!editingStudent} value={studentForm.level}
                  onChange={(e) => setStudentForm({ ...studentForm, level: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                  <option value="">Select level</option>
                  <option value="Level 1">Level 1</option>
                  <option value="Level 2">Level 2</option>
                  <option value="Level 3">Level 3</option>
                  <option value="Level 4">Level 4</option>
                  <option value="Level 5">Level 5</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input type="email" required value={studentForm.email}
                  onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                  placeholder={editingStudent ? '' : 'Used to create the student account'}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              {!editingStudent && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                  <PasswordInput value={studentForm.password} onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })}
                    required placeholder="Password the student will use to log in"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Parent</label>
                <div className="flex gap-3 mb-2">
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="radio" name="parentMode" checked={studentForm.parentMode === 'existing'}
                      onChange={() => setStudentForm({ ...studentForm, parentMode: 'existing' })} />
                    Select existing
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="radio" name="parentMode" checked={studentForm.parentMode === 'new'}
                      onChange={() => setStudentForm({ ...studentForm, parentMode: 'new' })} />
                    Create new
                  </label>
                </div>
                {studentForm.parentMode === 'existing' ? (
                  <select required value={studentForm.parentId}
                    onChange={(e) => setStudentForm({ ...studentForm, parentId: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                    <option value="">Select parent</option>
                    {parents.map((p) => (
                      <option key={p.id} value={p.id}>
                        {typeof p.userId === 'object' ? `${p.userId.firstName} ${p.userId.lastName}` : p.id}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="space-y-3 border border-slate-200 rounded-lg p-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input type="text" placeholder="Parent first name" required value={studentForm.parentFirstName}
                        onChange={(e) => setStudentForm({ ...studentForm, parentFirstName: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                      <input type="text" placeholder="Parent last name" required value={studentForm.parentLastName}
                        onChange={(e) => setStudentForm({ ...studentForm, parentLastName: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                    </div>
                    <input type="email" placeholder="Parent email (optional)" value={studentForm.parentEmail}
                      onChange={(e) => setStudentForm({ ...studentForm, parentEmail: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                    <input type="text" placeholder="Parent phone (optional)" value={studentForm.parentPhone}
                      onChange={(e) => setStudentForm({ ...studentForm, parentPhone: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                    <PasswordInput value={studentForm.parentPassword} onChange={(e) => setStudentForm({ ...studentForm, parentPassword: e.target.value })}
                      required placeholder="Parent password"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Gender</label>
                <select value={studentForm.gender}
                  onChange={(e) => setStudentForm({ ...studentForm, gender: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
                <input type="date" value={studentForm.dateOfBirth}
                  onChange={(e) => setStudentForm({ ...studentForm, dateOfBirth: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                <input type="text" value={studentForm.address}
                  onChange={(e) => setStudentForm({ ...studentForm, address: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setShowStudentForm(false); setEditingStudent(null); }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit"
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">
                  {editingStudent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showTeacherForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editingTeacher ? 'Edit Teacher' : 'Add Teacher'}</h2>
              <button onClick={() => { setShowTeacherForm(false); setEditingTeacher(null); }} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleTeacherSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">First Name</label>
                  <input type="text" required value={teacherForm.firstName}
                    onChange={(e) => setTeacherForm({ ...teacherForm, firstName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Last Name</label>
                  <input type="text" required value={teacherForm.lastName}
                    onChange={(e) => setTeacherForm({ ...teacherForm, lastName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                  <input type="email" required={!editingTeacher} value={teacherForm.email}
                    onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                  <PasswordInput value={teacherForm.password}
                    onChange={(e) => setTeacherForm({ ...teacherForm, password: e.target.value })}
                    required={!editingTeacher} placeholder={editingTeacher ? 'Leave blank to keep current' : ''}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Qualification</label>
                <input type="text" value={teacherForm.qualification}
                  onChange={(e) => setTeacherForm({ ...teacherForm, qualification: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                <input type="text" value={teacherForm.phone}
                  onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                <input type="text" value={teacherForm.address}
                  onChange={(e) => setTeacherForm({ ...teacherForm, address: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Hire Date</label>
                <input type="date" value={teacherForm.hireDate}
                  onChange={(e) => setTeacherForm({ ...teacherForm, hireDate: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Class</label>
                <select value={teacherForm.departmentId}
                  onChange={(e) => setTeacherForm({ ...teacherForm, departmentId: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                  <option value="">-- Select Class --</option>
                  {[...trades]
                    .sort((a, b) => {
                      const li = LEVEL_ORDER.indexOf(a.level || '');
                      const lj = LEVEL_ORDER.indexOf(b.level || '');
                      if (li !== lj) return (li === -1 ? 99 : li) - (lj === -1 ? 99 : lj);
                      return (a.code || a.name).localeCompare(b.code || b.name);
                    })
                    .map((t) => (
                      <option key={t.id} value={t.id}>{t.level ? `${t.level} ` : ''}{t.code || t.name}</option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Course *</label>
                {!editingTeacher && (
                  <div className="flex gap-3 mb-2">
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input type="radio" name="teacherCourseMode" checked={!teacherForm.newCourseMode}
                        onChange={() => setTeacherForm({ ...teacherForm, newCourseMode: false })} />
                      Select existing
                    </label>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input type="radio" name="teacherCourseMode" checked={teacherForm.newCourseMode}
                        onChange={() => setTeacherForm({ ...teacherForm, newCourseMode: true })} />
                      Create new course
                    </label>
                  </div>
                )}
                {editingTeacher || !teacherForm.newCourseMode ? (
                  <>
                    <select required
                      value={teacherForm.courseIds[0] || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTeacherForm({ ...teacherForm, courseIds: val ? [val] : [] });
                      }}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                      <option value="">-- Select Course --</option>
                      {courses.length === 0 && <option disabled>No courses available</option>}
                      {courses.map((course) => {
                        const t = course.teacherId;
                        const teacherId = !t ? '' : typeof t === 'string' ? t : t.id || '';
                        const taken = !!teacherId && teacherId !== (editingTeacher?.id ?? '');
                        return (
                          <option key={course.id} value={course.id} disabled={taken}>
                            {course.code} - {course.name}{taken ? ' (taken)' : ''}
                          </option>
                        );
                      })}
                    </select>
                    <p className="text-xs text-slate-400 mt-1">Each course can only have one teacher.</p>
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Course Name *</label>
                        <input type="text" required value={teacherForm.ncName}
                          onChange={(e) => setTeacherForm({ ...teacherForm, ncName: e.target.value })}
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Course Code *</label>
                        <input type="text" required value={teacherForm.ncCode}
                          onChange={(e) => setTeacherForm({ ...teacherForm, ncCode: e.target.value })}
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Level</label>
                        <select value={teacherForm.ncLevel}
                          onChange={(e) => setTeacherForm({ ...teacherForm, ncLevel: e.target.value })}
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                          <option value="">-- Select Level --</option>
                          {LEVEL_ORDER.map((l) => <option key={l} value={l}>{l}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Trade</label>
                        <select value={teacherForm.ncTrade}
                          onChange={(e) => setTeacherForm({ ...teacherForm, ncTrade: e.target.value })}
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                          <option value="">-- Select Trade --</option>
                          {[...trades]
                            .sort((a, b) => {
                              const li = LEVEL_ORDER.indexOf(a.level || '');
                              const lj = LEVEL_ORDER.indexOf(b.level || '');
                              if (li !== lj) return (li === -1 ? 99 : li) - (lj === -1 ? 99 : lj);
                              return (a.code || a.name).localeCompare(b.code || b.name);
                            })
                            .map((t) => (
                              <option key={t.id} value={t.id}>{t.level ? `${t.level} ` : ''}{t.code || t.name}</option>
                            ))}
                        </select>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400">Students matching the selected level &amp; trade will be enrolled automatically.</p>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setShowTeacherForm(false); setEditingTeacher(null); }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit"
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">
                  {editingTeacher ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showParentForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editingParent ? 'Edit Parent' : 'Add Parent'}</h2>
              <button onClick={() => { setShowParentForm(false); setEditingParent(null); }} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleParentSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">First Name</label>
                  <input type="text" required value={parentForm.firstName}
                    onChange={(e) => setParentForm({ ...parentForm, firstName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Last Name</label>
                  <input type="text" required value={parentForm.lastName}
                    onChange={(e) => setParentForm({ ...parentForm, lastName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                  <input type="email" required={!editingParent} value={parentForm.email}
                    onChange={(e) => setParentForm({ ...parentForm, email: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                  <PasswordInput value={parentForm.password}
                    onChange={(e) => setParentForm({ ...parentForm, password: e.target.value })}
                    required={!editingParent} placeholder={editingParent ? 'Leave blank to keep current' : ''}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                <input type="text" value={parentForm.phone}
                  onChange={(e) => setParentForm({ ...parentForm, phone: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                <input type="text" value={parentForm.address}
                  onChange={(e) => setParentForm({ ...parentForm, address: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              </div>
              <div className="relative">
                <label className="block text-sm font-medium text-slate-700 mb-1">Child</label>
                {!editingParent && (
                  <div className="flex gap-3 mb-2">
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input type="radio" name="childMode" checked={parentForm.childMode === 'new'}
                        onChange={() => setParentForm({ ...parentForm, childMode: 'new' })} />
                      Create new student
                    </label>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input type="radio" name="childMode" checked={parentForm.childMode === 'existing'}
                        onChange={() => setParentForm({ ...parentForm, childMode: 'existing' })} />
                      Select existing
                    </label>
                  </div>
                )}
                {editingParent || parentForm.childMode === 'existing' ? (
                  <>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {parentForm.childrenIds.map((id) => (
                        <span key={id} className="inline-flex items-center gap-1 px-2 py-1 bg-sky-100 text-sky-700 rounded-full text-sm">
                          {parentStudentName(id)}
                          <button type="button" onClick={() => setParentForm({ ...parentForm, childrenIds: parentForm.childrenIds.filter((cid) => cid !== id) })} className="hover:text-sky-900">
                            <X size={14} />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2 mb-2">
                      <select value={parentFormLevel}
                        onChange={(e) => { setParentFormLevel(e.target.value); setParentFormTrade(''); }}
                        className="border border-slate-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                        <option value="">All Levels</option>
                        {LEVEL_ORDER.map((l) => <option key={l} value={l}>{l}</option>)}
                      </select>
                      <select value={parentFormTrade}
                        onChange={(e) => setParentFormTrade(e.target.value)}
                        className="border border-slate-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                        <option value="">All Trades</option>
                        {parentFormAvailableTrades.map((t) => <option key={t.id} value={t.id}>{t.code || t.name}</option>)}
                      </select>
                    </div>
                    <div className="relative">
                      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input type="text" placeholder="Search by name..."
                        value={parentStudentSearch}
                        onChange={(e) => { setParentStudentSearch(e.target.value); setShowParentStudentDropdown(true); }}
                        onFocus={() => setShowParentStudentDropdown(true)}
                        className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                    </div>
                    {(showParentStudentDropdown || parentFormLevel || parentFormTrade) && (
                      <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                        {filteredParentStudents.length === 0 ? (
                          <div className="px-3 py-2 text-sm text-slate-400">No students found</div>
                        ) : (
                          filteredParentStudents.map((s) => {
                            const dept = s.departmentId && typeof s.departmentId === 'object' ? s.departmentId as Department : null;
                            const tradeLabel = dept ? (dept.code || dept.name) : '';
                            const levelLabel = s.level || '';
                            const tag = levelLabel || tradeLabel ? ` (${[levelLabel, tradeLabel].filter(Boolean).join(' ')})` : '';
                            return (
                              <button type="button" key={s.id}
                                onClick={() => {
                                  if (parentForm.childrenIds.length >= 2) return;
                                  setParentForm({ ...parentForm, childrenIds: [...parentForm.childrenIds, s.id] });
                                  setParentStudentSearch('');
                                  setShowParentStudentDropdown(false);
                                }}
                                disabled={parentForm.childrenIds.length >= 2}
                                className="w-full text-left px-3 py-2 text-sm hover:bg-sky-50 disabled:opacity-50 disabled:cursor-not-allowed">
                                {s.userId && typeof s.userId === 'object'
                                  ? `${s.userId.firstName} ${s.userId.lastName}`
                                  : s.id}
                                <span className="text-slate-400 text-xs">{tag}</span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-3 border border-slate-200 rounded-lg p-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input type="text" placeholder="Student first name" required value={parentForm.studentFirstName}
                        onChange={(e) => setParentForm({ ...parentForm, studentFirstName: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                      <input type="text" placeholder="Student last name" required value={parentForm.studentLastName}
                        onChange={(e) => setParentForm({ ...parentForm, studentLastName: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <select required value={parentForm.studentDepartmentId}
                        onChange={(e) => setParentForm({ ...parentForm, studentDepartmentId: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                        <option value="">Select trade</option>
                        {trades.map((t) => (
                          <option key={t.id} value={t.id}>{t.level ? `${t.level} ` : ''}{t.code || t.name}</option>
                        ))}
                      </select>
                      <select required value={parentForm.studentLevel}
                        onChange={(e) => setParentForm({ ...parentForm, studentLevel: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                        <option value="">Select level</option>
                        {availableLevels.map((l) => <option key={l} value={l}>{l}</option>)}
                      </select>
                    </div>
                    <input type="email" placeholder="Student email (optional)" value={parentForm.studentEmail}
                      onChange={(e) => setParentForm({ ...parentForm, studentEmail: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                    <PasswordInput value={parentForm.studentPassword} onChange={(e) => setParentForm({ ...parentForm, studentPassword: e.target.value })}
                      placeholder="Student password (optional)"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <select value={parentForm.studentGender}
                        onChange={(e) => setParentForm({ ...parentForm, studentGender: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                        <option value="">Select gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                      <input type="date" title="Date of birth" value={parentForm.studentDateOfBirth}
                        onChange={(e) => setParentForm({ ...parentForm, studentDateOfBirth: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                    </div>
                    <input type="text" placeholder="Student address (optional)" value={parentForm.studentAddress}
                      onChange={(e) => setParentForm({ ...parentForm, studentAddress: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setShowParentForm(false); setEditingParent(null); }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit"
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">
                  {editingParent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {groups.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6 text-center text-sm text-slate-500">No users found</div>
      )}

      <div className="space-y-4">
        {groups.map((g) => {
          const style = ROLE_STYLE[g.role];
          const searching = searchTerm.trim().length > 0;
          const isOpen = searching || (roleFilter !== 'ALL' ? roleFilter === g.role : expanded.has(g.role));
          return (
            <div key={g.role} className="bg-white rounded-xl shadow-sm overflow-hidden">
              <button
                onClick={() => toggleGroup(g.role)}
                className={`w-full flex items-center gap-3 px-5 py-3 border-b transition-colors ${style.header} ${isOpen ? 'border-b-slate-200' : 'border-transparent'}`}
              >
                <span className="shrink-0">{style.icon}</span>
                <span className="flex-1 text-left font-semibold text-sm">{g.label}</span>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-white/70">{g.users.length}</span>
                <ChevronDown size={18} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="overflow-x-auto">
                  {g.role === 'STUDENT' ? (
                    <div>
                      <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-slate-100 bg-slate-50">
                        <div className="relative flex-1 min-w-0 sm:min-w-[200px] sm:max-w-xs">
                          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            placeholder="Search students..."
                            value={studentSearch}
                            onChange={(e) => setStudentSearch(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
                          />
                        </div>
                        <label htmlFor="class-select" className="text-xs font-medium text-slate-600">Class:</label>
                        <select id="class-select" value={selectedClass || 'all'}
                          onChange={(e) => setSelectedClass(e.target.value)}
                          className="border border-slate-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                          <option value="all">All Classes ({studentUsers.length})</option>
                          {allStudentGroups.map((sg) => (
                            <option key={sg.key} value={sg.key}>
                              {sg.level} {sg.trade} ({sg.users.length})
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={openStudentCreate}
                          className="flex items-center gap-1 px-3 py-1 bg-sky-600 text-white rounded-lg text-xs font-medium hover:bg-sky-700 transition-colors ml-auto"
                        >
                          <Plus size={14} />
                          Add Student
                        </button>
                      </div>
                      <table className="w-full">
                        <thead className="bg-slate-50">
                          <tr>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Name</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Email</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Trade</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Level</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Parent</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredStudentUsersForClass.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="p-4 text-center text-sm text-slate-500">No students found</td>
                            </tr>
                          ) : filteredStudentGroups.map((group) => (
                            <Fragment key={group.key}>
                              <tr className="bg-slate-100">
                                <td colSpan={6} className="px-4 py-2.5 text-sm font-semibold text-slate-700">
                                  {group.label} ({group.users.length})
                                </td>
                              </tr>
                              {group.users.map((user) => {
                                const { stu, trade, level, parentUser } = studentDataFor(user);
                                return (
                                  <tr key={user.id} className="hover:bg-slate-50">
                                    <td className="p-3 text-sm font-medium text-slate-900">
                                      <button onClick={() => stu && openView(stu)}
                                        className="flex items-center gap-2 text-slate-900 hover:text-sky-600 transition-colors">
                                        <Eye size={16} className="text-slate-400" />
                                        {nameOfUser(user)}
                                      </button>
                                    </td>
                                    <td className="p-3 text-sm text-slate-600">{user.email}</td>
                                    <td className="p-3 text-sm text-slate-600">{trade}</td>
                                    <td className="p-3 text-sm text-slate-600">{level}</td>
                                    <td className="p-3 text-sm text-slate-600">{parentUser}</td>
                                    <td className="p-3">
                                      <div className="flex items-center gap-3">
                                        <button onClick={() => stu && openView(stu)}
                                          className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors">
                                          <Eye size={16} /> View
                                        </button>
                                        <button onClick={() => stu && openStudentEdit(stu, user)}
                                          className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors">
                                          <Edit2 size={16} /> Edit
                                        </button>
                                        <button onClick={() => handleDelete(user.id)}
                                          className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors">
                                          <Trash2 size={16} /> Delete
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </Fragment>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : g.role === 'TEACHER' ? (
                    <div>
                      <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-slate-100 bg-slate-50">
                        <div className="relative flex-1 min-w-0 sm:min-w-[200px] sm:max-w-xs">
                          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            placeholder="Search teachers..."
                            value={teacherSearch}
                            onChange={(e) => setTeacherSearch(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
                          />
                        </div>
                        <label className="text-xs font-medium text-slate-600">Class:</label>
                        <select value={teacherSelectedClass || 'all'}
                          onChange={(e) => setTeacherSelectedClass(e.target.value)}
                          className="border border-slate-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                          <option value="all">All Classes ({teacherUsers.length})</option>
                          {allTeacherGroups.map((tg) => (
                            <option key={tg.key} value={tg.key}>
                              {tg.level === 'Unassigned' && tg.trade === 'Unassigned' ? 'Unassigned' : `${tg.level} ${tg.trade}`} ({tg.users.length})
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={openTeacherCreate}
                          className="flex items-center gap-1 px-3 py-1 bg-sky-600 text-white rounded-lg text-xs font-medium hover:bg-sky-700 transition-colors ml-auto"
                        >
                          <Plus size={14} />
                          Add Teacher
                        </button>
                      </div>
                      <table className="w-full">
                        <thead className="bg-slate-50">
                          <tr>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Name</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Email</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Phone</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Level & Trade</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Courses</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Qualification</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredTeacherGroups.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="p-4 text-center text-sm text-slate-500">No teachers found</td>
                            </tr>
                          ) : filteredTeacherGroups.map((group) => (
                            <Fragment key={group.key}>
                              <tr className="bg-slate-100">
                                <td colSpan={7} className="px-4 py-2.5 text-sm font-semibold text-slate-700">
                                  {group.label} ({group.users.length})
                                </td>
                              </tr>
                              {group.users.map((user) => {
                                const { teacher, tCourses, qualification } = teacherDataFor(user);
                                const phone = teacher?.phone || user.phone || '-';
                                return (
                                  <tr key={user.id} className="hover:bg-slate-50">
                                    <td className="p-3 text-sm font-medium text-slate-900">{user.firstName} {user.lastName}</td>
                                    <td className="p-3 text-sm text-slate-600">{user.email}</td>
                                    <td className="p-3 text-sm text-slate-600">{phone}</td>
                                    <td className="p-3 text-sm text-slate-600">{group.level} {group.trade}</td>
                                    <td className="p-3 text-sm text-slate-600">
                                      {tCourses.length > 0 ? tCourses.map((c) => c.code).join(', ') : '-'}
                                    </td>
                                    <td className="p-3 text-sm text-slate-600">{qualification}</td>
                                    <td className="p-3">
                                      <div className="flex items-center gap-3">
                                        <button
                                          onClick={() => {
                                            const teacher = user.teacher as Teacher;
                                            if (teacher) openTeacherEdit(teacher, user);
                                          }}
                                          className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors"
                                        >
                                          <Edit2 size={16} /> Edit
                                        </button>
                                        <button
                                          onClick={() => handleDelete(user.id)}
                                          className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors"
                                        >
                                          <Trash2 size={16} /> Delete
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </Fragment>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : g.role === 'PARENT' ? (
                    <div>
                      <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-slate-100 bg-slate-50">
                        <div className="relative flex-1 min-w-0 sm:min-w-[200px] sm:max-w-xs">
                          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            placeholder="Search parents or children..."
                            value={parentSearch}
                            onChange={(e) => setParentSearch(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
                          />
                        </div>
                        <label className="text-xs font-medium text-slate-600">Class:</label>
                        <select value={parentSelectedClass || 'all'}
                          onChange={(e) => setParentSelectedClass(e.target.value)}
                          className="border border-slate-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500">
                          <option value="all">All Parents ({allParentUsers.length})</option>
                          {parentClassKeys.map((key) => {
                            const [level, trade] = key.split('::');
                            const count = allParentUsers.filter((u) => u.parent && parentInClass(u.parent, key)).length;
                            return (
                              <option key={key} value={key}>
                                {level} {trade} ({count})
                              </option>
                            );
                          })}
                        </select>
                        <button
                          onClick={openParentCreate}
                          className="flex items-center gap-1 px-3 py-1 bg-sky-600 text-white rounded-lg text-xs font-medium hover:bg-sky-700 transition-colors ml-auto"
                        >
                          <Plus size={14} />
                          Add Parent
                        </button>
                      </div>
                      <table className="w-full">
                        <thead className="bg-slate-50">
                          <tr>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Name</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Email</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Phone</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Children</th>
                            <th className="text-left p-3 text-sm font-medium text-slate-500">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredParentUsers.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="p-4 text-center text-sm text-slate-500">No parents found</td>
                            </tr>
                          ) : (
                            filteredParentUsers.map((user) => {
                              const parent = user.parent;
                              return (
                                <tr key={user.id} className="hover:bg-slate-50">
                                  <td className="p-3 text-sm font-medium text-slate-900">{user.firstName} {user.lastName}</td>
                                  <td className="p-3 text-sm text-slate-600">{user.email}</td>
                                  <td className="p-3 text-sm text-slate-600">{parent?.phone || '-'}</td>
                                  <td className="p-3 text-sm text-slate-600">
                                    {parent?.children && parent.children.length > 0
                                      ? parent.children.map((c: Student) => {
                                          const name = c.userId && typeof c.userId === 'object'
                                            ? `${c.userId.firstName} ${c.userId.lastName}`
                                            : c.id;
                                          const dept = c.departmentId && typeof c.departmentId === 'object' ? c.departmentId : null;
                                          const trade = dept ? dept.code || dept.name : '';
                                          const cls = c.level && trade ? ` (${c.level} ${trade})` : '';
                                          return `${name}${cls}`;
                                        }).join(', ')
                                      : '-'}
                                  </td>
                                  <td className="p-3">
                                    <div className="flex items-center gap-3">
                                      <button
                                        onClick={() => parent && openParentEdit(parent, user)}
                                        className="flex items-center gap-1 text-sm text-sky-600 hover:text-sky-800 transition-colors"
                                      >
                                        <Edit2 size={16} /> Edit
                                      </button>
                                      <button
                                        onClick={() => handleParentDelete(user.id)}
                                        className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors"
                                      >
                                        <Trash2 size={16} /> Delete
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <table className="w-full">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Name</th>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Email</th>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Phone</th>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {g.users.map((user) => renderUserRow(user))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {viewing.userId && typeof viewing.userId === 'object' ? `${viewing.userId.firstName} ${viewing.userId.lastName}` : '-'}
                </h2>
                <p className="text-sm text-slate-500">{viewing.level || '-'} · {viewing.departmentId && typeof viewing.departmentId === 'object' ? viewing.departmentId.name : '-'}</p>
              </div>
              <button onClick={closeView} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            <div className="flex overflow-x-auto border-b border-slate-200">
              {(['grades', 'discipline', 'attendance'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex items-center gap-2 px-4 sm:px-6 py-3 text-sm font-medium transition-colors ${
                    activeTab === tab ? 'text-sky-600 border-b-2 border-sky-600' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {tab === 'grades' ? <BarChart3 size={16} /> : tab === 'discipline' ? <AlertTriangle size={16} /> : <CalendarCheck size={16} />}
                  {tab === 'grades' ? 'Grades & Scores' : tab === 'discipline' ? 'Discipline' : 'Attendance'}
                </button>
              ))}
            </div>

            <div className="p-6">
              {detailLoading ? (
                <p className="text-sm text-slate-500">Loading...</p>
              ) : detailError ? (
                <p className="text-sm text-red-600">{detailError}</p>
              ) : detail ? (
                activeTab === 'grades' ? (
                  <div className="space-y-6">
                    <div className="bg-white rounded-lg border border-slate-200">
                      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200">
                        <FileText size={16} className="text-sky-600" />
                        <span className="text-sm font-medium text-slate-700">Assignment & Exam Results</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-slate-50">
                            <tr>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Type</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Title</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Course</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Score</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Result</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Feedback</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {detail.results.map((r) => (
                              <tr key={`${r.type}-${r.id}`} className="hover:bg-slate-50">
                                <td className="p-3 text-sm text-slate-600">{r.type === 'ASSIGNMENT' ? 'Assignment' : 'Exam'}</td>
                                <td className="p-3 text-sm font-medium text-slate-900">{r.title}</td>
                                <td className="p-3 text-sm text-slate-600">{r.courseName || '-'}</td>
                                <td className="p-3 text-sm text-slate-600">
                                  {r.score != null ? `${r.score}${r.maxScore ? `/${r.maxScore}` : ''}` : '-'}
                                </td>
                                <td className="p-3">
                                  <span className={`inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full ${competencyMeta(r.status).classes}`}>
                                    {competencyMeta(r.status).label}
                                  </span>
                                </td>
                                <td className="p-3 text-sm text-slate-600">{r.feedback || '-'}</td>
                              </tr>
                            ))}
                            {detail.results.length === 0 && (
                              <tr>
                                <td colSpan={6} className="p-3 text-center text-sm text-slate-500">No results yet</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg border border-slate-200">
                      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200">
                        <BarChart3 size={16} className="text-sky-600" />
                        <span className="text-sm font-medium text-slate-700">Marks</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-slate-50">
                            <tr>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Course</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Score</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Total</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Grade</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Term</th>
                              <th className="text-left p-3 text-sm font-medium text-slate-500">Remarks</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {detail.marks.map((m) => (
                              <tr key={m.id} className="hover:bg-slate-50">
                                <td className="p-3 text-sm font-medium text-slate-900">
                                  {m.courseId && typeof m.courseId === 'object' ? m.courseId.name : '-'}
                                </td>
                                <td className="p-3 text-sm text-slate-600">
                                  {m.score}
                                  {m.assignmentScore != null || m.examScore != null ? (
                                    <span className="block text-xs text-slate-400">
                                      A {m.assignmentScore ?? '-'}/50 · E {m.examScore ?? '-'}/50
                                    </span>
                                  ) : null}
                                </td>
                                <td className="p-3 text-sm text-slate-600">{m.totalScore ?? 100}</td>
                                <td className="p-3">
                                  {m.grade ? (
                                    <span className={`inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full ${competencyMeta(m.grade as StudentResult['status']).classes}`}>
                                      {competencyMeta(m.grade as StudentResult['status']).label}
                                    </span>
                                  ) : '-'}
                                </td>
                                <td className="p-3 text-sm text-slate-600">{m.term || '-'}</td>
                                <td className="p-3 text-sm text-slate-600">{m.remarks || '-'}</td>
                              </tr>
                            ))}
                            {detail.marks.length === 0 && (
                              <tr>
                                <td colSpan={6} className="p-3 text-center text-sm text-slate-500">No marks found</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ) : activeTab === 'discipline' ? (
                  <div className="overflow-x-auto">
                    <div className="mb-4 flex flex-wrap gap-3">
                      <div className="bg-sky-50 text-sky-700 rounded-lg px-4 py-2 text-sm font-medium">
                        Total: {detail.discipline.reduce((sum, d) => sum + (d.marksDeducted || 0), 0)} / 40 marks deducted
                      </div>
                      <div className="bg-emerald-50 text-emerald-700 rounded-lg px-4 py-2 text-sm font-medium">
                        Remaining: {detail.disciplineRemaining ?? 40} marks
                      </div>
                    </div>
                    <table className="w-full">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Date</th>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Incident</th>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Marks Removed</th>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Severity</th>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Action</th>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {detail.discipline.map((d) => (
                          <tr key={d.id} className="hover:bg-slate-50">
                            <td className="p-3 text-sm text-slate-900">{new Date(d.date).toLocaleDateString()}</td>
                            <td className="p-3 text-sm font-medium text-slate-900">{d.incident}</td>
                            <td className="p-3 text-sm font-medium text-rose-600">{d.marksDeducted ?? 0}</td>
                            <td className="p-3">
                              <span className={`inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full ${
                                d.severity === 'HIGH' || d.severity === 'SEVERE'
                                  ? 'bg-red-50 text-red-700'
                                  : d.severity === 'MEDIUM' || d.severity === 'MODERATE'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-slate-50 text-slate-700'
                              }`}>
                                {d.severity || '-'}
                              </span>
                            </td>
                            <td className="p-3 text-sm text-slate-600">{d.action || '-'}</td>
                            <td className="p-3 text-sm text-slate-600">{d.description || '-'}</td>
                          </tr>
                        ))}
                        {detail.discipline.length === 0 && (
                          <tr>
                            <td colSpan={6} className="p-3 text-center text-sm text-slate-500">No discipline records</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <div className="mb-4 flex flex-wrap gap-3">
                      <div className="bg-emerald-50 text-emerald-700 rounded-lg px-4 py-2 text-sm font-medium">
                        Present: {detail.attendance.filter((a) => a.status === 'PRESENT').length}
                      </div>
                      <div className="bg-red-50 text-red-700 rounded-lg px-4 py-2 text-sm font-medium">
                        Absent: {detail.attendance.filter((a) => a.status === 'ABSENT').length}
                      </div>
                      <div className="bg-amber-50 text-amber-700 rounded-lg px-4 py-2 text-sm font-medium">
                        Late: {detail.attendance.filter((a) => a.status === 'LATE').length}
                      </div>
                      <div className="bg-slate-50 text-slate-700 rounded-lg px-4 py-2 text-sm font-medium">
                        Total: {detail.attendance.length} days
                      </div>
                    </div>
                    <table className="w-full">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Date</th>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Course</th>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Status</th>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Term</th>
                          <th className="text-left p-3 text-sm font-medium text-slate-500">Remarks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {detail.attendance.map((a) => (
                          <tr key={a.id} className="hover:bg-slate-50">
                            <td className="p-3 text-sm text-slate-900">{new Date(a.date).toLocaleDateString()}</td>
                            <td className="p-3 text-sm text-slate-600">
                              {a.courseId && typeof a.courseId === 'object' ? a.courseId.name : '-'}
                            </td>
                            <td className="p-3">
                              <span className={`inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full ${
                                a.status === 'PRESENT'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : a.status === 'ABSENT'
                                  ? 'bg-red-50 text-red-700'
                                  : a.status === 'LATE'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-slate-50 text-slate-700'
                              }`}>
                                {a.status}
                              </span>
                            </td>
                            <td className="p-3 text-sm text-slate-600">{a.term || '-'}</td>
                            <td className="p-3 text-sm text-slate-600">{a.remarks || '-'}</td>
                          </tr>
                        ))}
                        {detail.attendance.length === 0 && (
                          <tr>
                            <td colSpan={5} className="p-3 text-center text-sm text-slate-500">No attendance records</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )
              ) : (
                <p className="text-sm text-slate-500">Loading...</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
