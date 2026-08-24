import { useState, useEffect, useCallback, useMemo, Fragment } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../api/client';
import { Wallet, Users, GraduationCap, Plus, X, Search, Check, ChevronDown } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { groupStudentsByLevelTrade, departmentOf } from '../../utils/groupStudents';
import type { Student } from '../../types';

const TERMS = ['Term 1', 'Term 2', 'Term 3'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const STUDENT_FEE_TYPES = [
  { value: 'SCHOOL_FEE', label: 'School Fee', total: 200000 },
  { value: 'LUNCH', label: 'Lunch Money', total: 25000 },
] as const;

const SALARY_BY_ROLE: Record<string, number> = {
  TEACHER: 200000,
  DOS: 250000,
  DOD: 250000,
  BURSAR: 300000,
};

interface StaffUser { id: string; firstName: string; lastName: string; email: string; role: string }
interface TeacherRecord {
  _id: string;
  userId: { id?: string; _id?: string; firstName: string; lastName: string; email: string; role?: string };
  departmentId?: { name: string } | null;
  courseIds?: Array<{ name: string; code: string }>;
}
interface Budget { _id: string; id: string; name: string; category: string; amount: number; term: string; year: number }
interface StaffPayment {
  _id: string; userId: StaffUser; budgetId?: Budget; amount: number; type: string; term: string; year: number; month: number; description: string; paid: boolean; paidAt?: string;
}
interface StudentPayment {
  _id: string;
  studentId: Student;
  amount: number;
  amountPaid: number;
  type: string;
  term: string;
  year: number;
  description: string;
  paidAt?: string;
}

const FMT = (n: number) => `${n.toLocaleString()} RWF`;

function StaffPaymentsSection() {
  const [payments, setPayments] = useState<StaffPayment[]>([]);
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ userId: '', amount: '', type: 'SALARY' as string, term: 'Term 1', year: String(new Date().getFullYear()), month: String(new Date().getMonth() + 1), description: '', budgetId: '' });
  const [filterMonth, setFilterMonth] = useState('');
  const [filterPaid, setFilterPaid] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    const [payRes, sRes, bRes, tRes] = await Promise.all([
      api.get('/staff-payments', { params: { ...(filterMonth ? { month: filterMonth } : {}) } }),
      api.get('/users/staff'),
      api.get('/budgets', { params: { year: new Date().getFullYear() } }),
      api.get('/teachers'),
    ]);
    setPayments(payRes.data.payments || []);
    setStaff(sRes.data.users || []);
    setBudgets(bRes.data.budgets || []);
    setTeachers(tRes.data.teachers || []);
  }, [filterMonth]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try { await fetchData(); } catch { if (!cancelled) setError('Failed to load data'); } finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [fetchData]);

  const staffName = (u: StaffUser) => `${u.firstName} ${u.lastName}`;

  const salaryFor = (role: string) => SALARY_BY_ROLE[role] || 200000;

  const uidOf = (u: unknown) => {
    if (u && typeof u === 'object') {
      const o = u as { id?: string; _id?: string };
      return String(o.id || o._id || '');
    }
    return String(u || '');
  };

  const deptFor = (userId: string) => {
    const t = teachers.find((tc) => uidOf(tc.userId) === userId);
    if (!t) return '-';
    if (t.departmentId?.name) return t.departmentId.name;
    if (t.courseIds && t.courseIds.length > 0) return [...new Set(t.courseIds.map((c) => c.name))].join(', ');
    return '-';
  };

  const paymentFor = (userId: string): StaffPayment | null => {
    let list = payments.filter((p) => p.userId && uidOf(p.userId) === userId);
    if (filterMonth) list = list.filter((p) => p.month === Number(filterMonth));
    if (list.length === 0) return null;
    return [...list].sort((a, b) => (b.year - a.year) || (b.month - a.month))[0];
  };

  const openAddFor = (member?: StaffUser) => {
    const s = member || staff[0];
    const role = s?.role || 'TEACHER';
    setForm({
      userId: s?.id || '',
      amount: String(salaryFor(role)),
      type: 'SALARY',
      term: 'Term 1',
      year: String(new Date().getFullYear()),
      month: filterMonth || String(new Date().getMonth() + 1),
      description: `${role} salary`,
      budgetId: '',
    });
    setShowForm(true);
  };

  const grouped = useMemo(() => {
    const q = search.toLowerCase().trim();
    const roleOrder: Record<string, number> = { DOS: 0, DOD: 1, BURSAR: 2, TEACHER: 3 };
    const filtered = staff
      .map((s) => ({ member: s, payment: paymentFor(s.id) }))
      .filter(({ member, payment }) => {
        if (filterPaid && (!payment || String(payment.paid) !== filterPaid)) return false;
        if (!q) return true;
        return (
          staffName(member).toLowerCase().includes(q) ||
          deptFor(member.id).toLowerCase().includes(q) ||
          (member.role || '').toLowerCase().includes(q)
        );
      });
    const map = new Map<string, { key: string; label: string; members: { member: StaffUser; payment: StaffPayment | null }[] }>();
    filtered.forEach((row) => {
      const dept = deptFor(row.member.id);
      if (!map.has(dept)) map.set(dept, { key: dept, label: dept === '-' ? 'Administration' : dept, members: [] });
      map.get(dept)!.members.push(row);
    });
    const groups = [...map.values()];
    groups.forEach((g) =>
      g.members.sort((a, b) =>
        (roleOrder[a.member.role] ?? 9) - (roleOrder[b.member.role] ?? 9) ||
        a.member.firstName.localeCompare(b.member.firstName)
      )
    );
    groups.sort((a, b) => {
      if (a.key === '-') return -1;
      if (b.key === '-') return 1;
      return a.label.localeCompare(b.label);
    });
    return { groups, total: filtered.length };
  }, [staff, payments, teachers, search, filterMonth, filterPaid]);

  const handleStaffChange = (userId: string) => {
    const user = staff.find((s) => s.id === userId);
    const role = user?.role || 'TEACHER';
    const salary = salaryFor(role);
    setForm({ ...form, userId, amount: String(salary), description: `${role} salary` });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/staff-payments', {
        ...form,
        amount: Number(form.amount),
        year: Number(form.year),
        month: Number(form.month),
        budgetId: form.budgetId || undefined,
      });
      setShowForm(false);
      fetchData();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const linkBudget = async (p: StaffPayment, budgetId: string) => {
    try {
      await api.put(`/staff-payments/${p._id}`, { budgetId: budgetId || null });
      fetchData();
    } catch { setError('Failed to link budget'); }
  };

  const togglePaid = async (p: StaffPayment) => {
    try {
      const payload: Record<string, unknown> = { paid: !p.paid };
      if (!p.budgetId && budgets.length === 1) {
        payload.budgetId = budgets[0]._id;
      }
      await api.put(`/staff-payments/${p._id}`, payload);
      fetchData();
    } catch { setError('Failed to update'); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this payment?')) return;
    try { await api.delete(`/staff-payments/${id}`); fetchData(); } catch { setError('Failed to delete'); }
  };

  if (loading) return <div className="p-6 text-slate-500">Loading payments...</div>;

  return (
    <div className="space-y-6">
      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search e.g. L3SWD, L3CSA, or a name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 w-56"
            />
          </div>
          <select value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="">All months</option>
            {MONTHS.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
          </select>
          <select value={filterPaid} onChange={(e) => setFilterPaid(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="">All status</option>
            <option value="true">Paid</option>
            <option value="false">Pending</option>
          </select>
          <span className="text-sm text-slate-500">{grouped.total} of {staff.length} staff</span>
        </div>
        <button onClick={() => openAddFor()} className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">
          <Plus size={16} /> Add Payment
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Name</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Role</th>
                <th className="text-right p-4 text-sm font-medium text-slate-500">Amount</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Budget</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Status</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {grouped.groups.map((group) => (
                <Fragment key={group.key}>
                  <tr
                    className="bg-slate-100 cursor-pointer select-none hover:bg-slate-200"
                    onClick={() => setOpen((prev) => ({ ...prev, [group.key]: !prev[group.key] }))}
                  >
                    <td colSpan={6} className="px-4 py-2.5 text-sm font-semibold text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <ChevronDown size={16} className={`transition-transform ${open[group.key] ? '' : '-rotate-90'}`} />
                        {group.label} ({group.members.length})
                      </span>
                    </td>
                  </tr>
                  {open[group.key] && group.members.map(({ member, payment }) => {
                    const role = member.role || 'TEACHER';
                    return (
                      <tr key={member.id} className="hover:bg-slate-50">
                    <td className="p-4 text-sm font-medium text-slate-900">{staffName(member)}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${role === 'DOS' || role === 'DOD' ? 'bg-purple-100 text-purple-700' : role === 'BURSAR' ? 'bg-teal-100 text-teal-700' : 'bg-sky-100 text-sky-700'}`}>
                        {role}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-right font-medium text-slate-900">
                      {payment ? FMT(payment.amount) : <span className="font-normal italic text-amber-600">Not yet paid</span>}
                    </td>
                    <td className="p-4">
                      {payment ? (
                        <select
                          value={typeof payment.budgetId === 'object' && payment.budgetId ? payment.budgetId._id : ''}
                          onChange={(e) => linkBudget(payment, e.target.value)}
                          className="border border-slate-200 rounded px-2 py-1 text-xs max-w-[160px]"
                        >
                          <option value="">No budget</option>
                          {budgets.map((b) => (
                            <option key={b._id} value={b._id}>{b.name}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs italic text-slate-400">Not yet paid</span>
                      )}
                    </td>
                    <td className="p-4">
                      {payment ? (
                        <button onClick={() => togglePaid(payment)} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${payment.paid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                          <Check size={12} /> {payment.paid ? 'Paid' : 'Pending'}
                        </button>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500">No Record</span>
                      )}
                    </td>
                    <td className="p-4">
                      {payment ? (
                        <button onClick={() => handleDelete(payment._id)} className="text-red-600 hover:text-red-800 text-sm">Delete</button>
                      ) : (
                        <button onClick={() => openAddFor(member)} className="text-sky-600 hover:text-sky-800 text-sm font-medium">Record</button>
                      )}
                    </td>
                      </tr>
                    );
                  })}
                </Fragment>
              ))}
              {grouped.total === 0 && (
                <tr><td colSpan={6} className="p-4 text-center text-sm text-slate-500">No staff found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">New Payment</h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Staff Member</label>
                  <select required value={form.userId} onChange={(e) => handleStaffChange(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">Select staff</option>
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>{staffName(s)} ({s.role} - {FMT(salaryFor(s.role))}/mo)</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Amount (RWF)</label>
                  <input type="number" required min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Budget (optional)</label>
                  <select value={form.budgetId} onChange={(e) => setForm({ ...form, budgetId: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">No budget</option>
                    {budgets.map((b) => (
                      <option key={b._id} value={b._id}>{b.name} ({b.category})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Term</label>
                  <select value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    {TERMS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Month</label>
                  <select value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    {MONTHS.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Year</label>
                  <input type="number" required value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                  <input type="text" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50">{saving ? 'Saving...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StudentPaymentsSection({ statusFilter }: { statusFilter: string }) {
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<StudentPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ studentId: '', type: 'SCHOOL_FEE', term: 'Term 1', year: String(new Date().getFullYear()), amountPaid: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [filterTerm, setFilterTerm] = useState('');
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const fetchData = useCallback(async () => {
    const params: Record<string, string> = {};
    if (filterTerm) params.term = filterTerm;
    const [sRes, pRes] = await Promise.all([
      api.get('/students'),
      api.get('/student-payments', { params }),
    ]);
    setStudents(sRes.data.students || []);
    setPayments(pRes.data.payments || []);
  }, [filterTerm]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try { await fetchData(); } catch { if (!cancelled) setError('Failed to load data'); } finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [fetchData]);

  const nameOf = (s: Student) =>
    s.userId && typeof s.userId === 'object' ? `${s.userId.firstName} ${s.userId.lastName}` : '-';

  const tradeName = (s: Student) => {
    const dept = departmentOf(s);
    return dept?.name || '-';
  };

  const parentName = (s: Student) => {
    const pid = s.parentId;
    if (pid && typeof pid === 'object') {
      const u = (pid as { userId?: unknown }).userId;
      if (u && typeof u === 'object') {
        const o = u as { firstName?: string; lastName?: string };
        return `${o.firstName || ''} ${o.lastName || ''}`.trim() || '-';
      }
    }
    return '-';
  };

  const sid = (p: StudentPayment) =>
    typeof p.studentId === 'object'
      ? ((p.studentId as { id?: string }).id || (p.studentId as { _id?: string })._id || '')
      : p.studentId;

  const paymentsFor = (studentId: string) => payments.filter((p) => sid(p) === studentId);

  const studentStatus = (s: Student): 'FULLY_PAID' | 'PARTIAL' | 'UNPAID' => {
    let paid = 0;
    let remaining = 0;
    for (const t of STUDENT_FEE_TYPES) {
      const p = payments.find((x) => sid(x) === s.id && x.type === t.value);
      const val = p ? p.amountPaid : 0;
      paid += Math.min(val, t.total);
      remaining += Math.max(t.total - val, 0);
    }
    if (remaining === 0) return 'FULLY_PAID';
    return paid > 0 ? 'PARTIAL' : 'UNPAID';
  };

  const STATUS_LABELS: Record<string, string> = {
    FULLY_PAID: 'fully paid',
    PARTIAL: 'partial',
    UNPAID: 'unpaid',
    PENDING: 'with pending fees',
    PAID: 'who have paid (fully or partially)',
  };

  const matchesFilter = (s: Student) => {
    if (!statusFilter) return true;
    const st = studentStatus(s);
    if (statusFilter === 'PENDING') return st !== 'FULLY_PAID';
    if (statusFilter === 'PAID') return st !== 'UNPAID';
    return st === statusFilter;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/student-payments', {
        studentId: form.studentId,
        type: form.type,
        term: form.term,
        year: Number(form.year),
        amountPaid: Number(form.amountPaid) || 0,
        description: form.description,
      });
      setShowForm(false);
      setForm({ studentId: '', type: 'SCHOOL_FEE', term: 'Term 1', year: String(new Date().getFullYear()), amountPaid: '', description: '' });
      fetchData();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this payment record?')) return;
    try { await api.delete(`/student-payments/${id}`); fetchData(); } catch { setError('Failed to delete'); }
  };

  const updateAmountPaid = async (p: StudentPayment, newAmount: number) => {
    try {
      await api.put(`/student-payments/${p._id}`, { amountPaid: newAmount });
      fetchData();
    } catch { setError('Failed to update'); }
  };

  const allStudents = useMemo(() => {
    const q = search.toLowerCase().trim();
    return students.filter((s) => {
      if (!matchesFilter(s)) return false;
      if (!q) return true;
      const name = nameOf(s).toLowerCase();
      const trade = tradeName(s).toLowerCase();
      const level = (s.level || '').toLowerCase();
      return name.includes(q) || trade.includes(q) || level.includes(q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students, search, payments, statusFilter]);

  if (loading) return <div className="p-6 text-slate-500">Loading...</div>;

  const groups = groupStudentsByLevelTrade(allStudents);
  const selectedKey = selectedClass || 'all';
  let visibleGroups = selectedKey === 'all'
    ? groups
    : groups.filter((g) => `${g.level}::${g.trade}` === selectedKey);
  if (visibleGroups.length === 0 && groups.length > 0) visibleGroups = groups;
  const defaultOpen = !!statusFilter;

  return (
    <div className="space-y-6">
      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      {statusFilter && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-sky-50 border border-sky-200 rounded-lg text-sm text-sky-800">
          <span>
            Showing {allStudents.length} student{allStudents.length === 1 ? '' : 's'} {STATUS_LABELS[statusFilter] || statusFilter}.
          </span>
          <Link to="/bursar/payments?tab=students" className="font-medium underline hover:no-underline">Show all students</Link>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, trade, level..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="all">All Classes</option>
            {groups.map((g) => (
              <option key={`${g.level}::${g.trade}`} value={`${g.level}::${g.trade}`}>
                {g.level} {g.trade} ({g.students.length})
              </option>
            ))}
          </select>
          <select value={filterTerm} onChange={(e) => setFilterTerm(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="">All terms</option>
            {TERMS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <button onClick={() => { setForm({ studentId: students[0]?.id || '', type: 'SCHOOL_FEE', term: 'Term 1', year: String(new Date().getFullYear()), amountPaid: '', description: '' }); setShowForm(true); }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">
          <Plus size={16} /> Record Payment
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Name</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Level & Trade</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Parent</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Fee Type</th>
                <th className="text-right p-4 text-sm font-medium text-slate-500">Paid</th>
                <th className="text-right p-4 text-sm font-medium text-slate-500">Remaining</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Status</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleGroups.map((group) => {
                const groupKey = `${group.level}::${group.trade}`;
                const isOpen = open[groupKey] ?? defaultOpen;
                return (
                <Fragment key={groupKey}>
                  <tr
                    className="bg-slate-100 cursor-pointer select-none hover:bg-slate-200"
                    onClick={() => setOpen((prev) => ({ ...prev, [groupKey]: !isOpen }))}
                  >
                    <td colSpan={8} className="px-4 py-2.5 text-sm font-semibold text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <ChevronDown size={16} className={`transition-transform ${isOpen ? '' : '-rotate-90'}`} />
                        {group.level} {group.trade} ({group.students.length})
                      </span>
                    </td>
                  </tr>
                  {isOpen && group.students.map((student) => {
                    const pmts = paymentsFor(student.id);
                    const allTypes = STUDENT_FEE_TYPES.map((t) => {
                      const existing = pmts.find((p) => p.type === t.value);
                      return { ...t, payment: existing || null };
                    });

                    if (pmts.length === 0) {
                      return (
                        <tr key={student.id} className="hover:bg-slate-50">
                          <td className="p-4 text-sm font-medium text-slate-900">{nameOf(student)}</td>
                          <td className="p-4 text-sm text-slate-600">{student.level || '-'} / {tradeName(student)}</td>
                          <td className="p-4 text-sm text-slate-600">{parentName(student)}</td>
                          <td colSpan={5} className="p-4 text-sm text-slate-400 italic">No payments recorded</td>
                        </tr>
                      );
                    }

                    return allTypes.map((t, i) => {
                      const p = t.payment;
                      const paid = p ? p.amountPaid : 0;
                      const remaining = t.total - paid;
                      const isFull = paid >= t.total;
                      const rowSpan = i === 0 ? allTypes.length : undefined;

                      return (
                        <tr key={`${student.id}-${t.value}`} className="hover:bg-slate-50">
                          {i === 0 && (
                            <>
                              <td className="p-4 text-sm font-medium text-slate-900" rowSpan={rowSpan}>{nameOf(student)}</td>
                              <td className="p-4 text-sm text-slate-600" rowSpan={rowSpan}>{student.level || '-'} / {tradeName(student)}</td>
                              <td className="p-4 text-sm text-slate-600" rowSpan={rowSpan}>{parentName(student)}</td>
                            </>
                          )}
                          <td className="p-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${t.value === 'SCHOOL_FEE' ? 'bg-sky-100 text-sky-700' : 'bg-amber-100 text-amber-700'}`}>
                              {t.label}
                            </span>
                          </td>
                          <td className="p-4 text-sm text-right font-medium text-emerald-700">{FMT(paid)}</td>
                          <td className="p-4 text-sm text-right font-medium text-rose-600">{remaining > 0 ? FMT(remaining) : '-'}</td>
                          <td className="p-4">
                            {isFull ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">Fully Paid</span>
                            ) : paid > 0 ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">Partial</span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">Unpaid</span>
                            )}
                          </td>
                          <td className="p-4 flex items-center gap-2">
                            {p && !isFull && (
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min="0"
                                  max={t.total - paid}
                                  placeholder="Add"
                                  className="w-20 border border-slate-300 rounded px-2 py-1 text-xs"
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      const val = Number((e.target as HTMLInputElement).value);
                                      if (val > 0) { updateAmountPaid(p, paid + val); (e.target as HTMLInputElement).value = ''; }
                                    }
                                  }}
                                />
                                <button
                                  onClick={(e) => {
                                    const input = (e.target as HTMLElement).closest('td')?.querySelector('input') as HTMLInputElement;
                                    const val = Number(input?.value);
                                    if (val > 0) { updateAmountPaid(p, paid + val); input.value = ''; }
                                  }}
                                  className="text-xs bg-sky-600 text-white px-2 py-1 rounded hover:bg-sky-700"
                                >+</button>
                              </div>
                            )}
                            {p && (
                              <button onClick={() => handleDelete(p._id)} className="text-red-500 hover:text-red-700 text-xs">Del</button>
                            )}
                          </td>
                        </tr>
                      );
                    });
                  })}
                </Fragment>
                );
              })}
              {allStudents.length === 0 && (
                <tr><td colSpan={8} className="p-4 text-center text-sm text-slate-500">No students found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Record Payment</h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Student</label>
                <select required value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                  <option value="">Select student</option>
                  {students.map((s) => <option key={s.id} value={s.id}>{nameOf(s)} - {s.level || '?'} {tradeName(s)}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Payment Type</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                  {STUDENT_FEE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label} (Total: {FMT(t.total)})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Amount to Pay (RWF)</label>
                <input type="number" required min="0" max={STUDENT_FEE_TYPES.find((t) => t.value === form.type)?.total} step="1000" value={form.amountPaid}
                  onChange={(e) => setForm({ ...form, amountPaid: e.target.value })}
                  placeholder={`Max: ${FMT(STUDENT_FEE_TYPES.find((t) => t.value === form.type)?.total || 0)}`}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                <p className="text-xs text-slate-500 mt-1">Full amount: {FMT(STUDENT_FEE_TYPES.find((t) => t.value === form.type)?.total || 0)}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Term</label>
                <select value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                  {TERMS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Year</label>
                <input type="number" required value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description (optional)</label>
                <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50">{saving ? 'Saving...' : 'Record'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const VALID_STATUSES = ['FULLY_PAID', 'PARTIAL', 'UNPAID', 'PENDING', 'PAID'];

export default function Payments() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'students' ? 'students' : 'staff';
  const statusParam = searchParams.get('status') || '';
  const statusFilter = VALID_STATUSES.includes(statusParam) ? statusParam : '';

  return (
    <div className="space-y-6">
      <PageHeader icon={Wallet} title="Payments" subtitle="Manage staff salaries and student fees" />

      <div className="flex gap-2 bg-white rounded-xl shadow-sm p-1.5 w-fit">
        <button
          onClick={() => setSearchParams({})}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'staff' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          <Users size={16} /> Staff Payments
        </button>
        <button
          onClick={() => setSearchParams({ tab: 'students' })}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'students' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          <GraduationCap size={16} /> Student Payments
        </button>
      </div>

      {tab === 'staff' ? <StaffPaymentsSection /> : <StudentPaymentsSection statusFilter={statusFilter} />}
    </div>
  );
}
