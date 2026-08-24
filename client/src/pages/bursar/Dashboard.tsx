import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import {
  LayoutDashboard, TrendingUp, TrendingDown, Users, RefreshCw, GraduationCap,
  PiggyBank, Plus, Trash2, Pencil, X, ChevronRight,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip as ReTooltip, Legend as ReLegend, ResponsiveContainer, CartesianGrid } from 'recharts';
import PageHeader from '../../components/common/PageHeader';
import WelcomeBanner from '../../components/common/WelcomeBanner';
import PieChartCard from '../../components/common/PieChartCard';
import StatCard from '../../components/common/StatCard';

const CATEGORIES = ['Salaries', 'Utilities', 'Supplies', 'Maintenance', 'Transport', 'Events', 'Technology', 'Other'];
const TERMS = ['Term 1', 'Term 2', 'Term 3'];

interface Budget {
  _id: string; name: string; category: string; amount: number; spent: number; term: string; year: number; notes?: string;
}

interface LinkedStaffPayment {
  _id: string;
  userId: { firstName: string; lastName: string; role?: string };
  amount: number;
  budgetId?: string;
  paid: boolean;
  term: string;
  year: number;
  month: number;
}

interface RecentTransaction {
  _id: string;
  date: string;
  description: string;
  type: string;
  amount: number;
}

interface FinanceSummary {
  month: { income: number; expense: number; balance: number };
  year: { income: number; expense: number; balance: number };
  recentTransactions: RecentTransaction[];
}

export default function Dashboard() {
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [studentPaySummary, setStudentPaySummary] = useState<{ totalPaid: number; totalPending: number; totalDue: number; fullyPaidCount: number; partialCount: number; unpaidCount: number } | null>(null);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [linkedPaymentsList, setLinkedPaymentsList] = useState<LinkedStaffPayment[]>([]);
  const [filterYear, setFilterYear] = useState(String(new Date().getFullYear()));
  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [budgetForm, setBudgetForm] = useState({ name: '', category: 'Salaries', amount: '', term: 'Term 1', year: String(new Date().getFullYear()), notes: '' });
  const [savingBudget, setSavingBudget] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
    const budgetParams: Record<string, string> = {};
    if (filterYear) budgetParams.year = filterYear;
    const [txRes, spRes, bRes, lpRes] = await Promise.all([
      api.get('/transactions/summary'),
      api.get('/student-payments/summary'),
      api.get('/budgets', { params: budgetParams }),
      api.get('/staff-payments', { params: { year: filterYear || new Date().getFullYear() } }),
    ]);
    setSummary(txRes.data);
    setStudentPaySummary(spRes.data);
    setBudgets(bRes.data.budgets || []);
    setLinkedPaymentsList(lpRes.data.payments || []);
  }, [filterYear]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await fetchData();
      } catch {
        if (!cancelled) setError('Failed to load dashboard');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [fetchData]);

  const openCreateBudget = () => {
    setEditingBudget(null);
    setBudgetForm({ name: '', category: 'Salaries', amount: '', term: 'Term 1', year: String(new Date().getFullYear()), notes: '' });
    setShowBudgetForm(true);
  };

  const openEditBudget = (b: Budget) => {
    setEditingBudget(b);
    setBudgetForm({ name: b.name, category: b.category, amount: String(b.amount), term: b.term, year: String(b.year), notes: b.notes || '' });
    setShowBudgetForm(true);
  };

  const handleBudgetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBudget(true);
    setError('');
    try {
      const payload = { ...budgetForm, amount: Number(budgetForm.amount), year: Number(budgetForm.year) };
      if (editingBudget) {
        await api.put(`/budgets/${editingBudget._id}`, payload);
      } else {
        await api.post('/budgets', payload);
      }
      setShowBudgetForm(false);
      setLoading(true);
      fetchData();
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(message || 'Failed to save budget');
    } finally {
      setSavingBudget(false);
    }
  };

  const handleBudgetDelete = async (id: string) => {
    if (!window.confirm('Delete this budget?')) return;
    try {
      await api.delete(`/budgets/${id}`);
      fetchData();
    } catch {
      setError('Failed to delete budget');
    }
  };

  const linkedPayments = (budgetId: string) =>
    linkedPaymentsList.filter((p) => p.budgetId === budgetId && p.paid);

  const handleMonthIncome = () => {
    if ((summary?.month?.income ?? 0) > 0) {
      navigate('/bursar/transactions');
    } else {
      setNotice('No month income yet...');
      window.setTimeout(() => setNotice(''), 4000);
    }
  };

  if (error && !showBudgetForm) {
    return (
      <div className="space-y-6">
        <PageHeader icon={LayoutDashboard} title="Bursar Dashboard" subtitle="Financial overview" />
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-700 mb-3">{error}</p>
          <button onClick={() => { setLoading(true); setError(''); fetchData().catch(() => setError('Failed')).finally(() => setLoading(false)); }} className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700">
            <RefreshCw size={16} /> Retry
          </button>
        </div>
      </div>
    );
  }

  const fmt = (n: number) => `${n.toLocaleString()} RWF`;

  const paymentStatusData = [
    { name: 'Fully Paid', value: studentPaySummary?.fullyPaidCount ?? 0, color: '#10b981' },
    { name: 'Partial', value: studentPaySummary?.partialCount ?? 0, color: '#f59e0b' },
    { name: 'Unpaid', value: studentPaySummary?.unpaidCount ?? 0, color: '#ef4444' },
  ];

  const cashFlowData = summary
    ? [
        { period: 'This Month', income: summary.month?.income ?? 0, expenses: summary.month?.expense ?? 0 },
        { period: 'This Year', income: summary.year?.income ?? 0, expenses: summary.year?.expense ?? 0 },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader icon={LayoutDashboard} title="Bursar Dashboard" subtitle="Financial overview at a glance" />

      <WelcomeBanner name="Bursar" subtitle="Here is the financial snapshot for today." />

      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl shadow-sm p-6 animate-pulse">
              <div className="h-3 bg-slate-200 rounded w-20" />
              <div className="h-6 bg-slate-200 rounded w-12 mt-2" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard label="Month Income" value={fmt(summary?.month?.income ?? 0)} icon={TrendingUp} color="bg-emerald-50 text-emerald-600" onClick={handleMonthIncome} />
          <StatCard label="Month Expenses" value={fmt(summary?.month?.expense ?? 0)} icon={TrendingDown} color="bg-red-50 text-red-600" to="/bursar/transactions" />
          <StatCard label="Student Fees Collected" value={fmt(studentPaySummary?.totalPaid ?? 0)} icon={GraduationCap} color="bg-sky-50 text-sky-600" to="/bursar/payments?tab=students&status=PAID" />
          <StatCard label="Student Fees Pending" value={fmt(studentPaySummary?.totalPending ?? 0)} icon={Users} color="bg-amber-50 text-amber-600" to="/bursar/payments?tab=students&status=UNPAID" />
        </div>
      )}

      {notice && (
        <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-sm">{notice}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Students Fully Paid', value: studentPaySummary?.fullyPaidCount ?? 0, valueClass: 'text-emerald-600', status: 'FULLY_PAID' },
          { label: 'Students Partial', value: studentPaySummary?.partialCount ?? 0, valueClass: 'text-amber-600', status: 'PARTIAL' },
          { label: 'Students Unpaid', value: studentPaySummary?.unpaidCount ?? 0, valueClass: 'text-rose-600', status: 'UNPAID' },
          { label: 'Total Due', value: fmt(studentPaySummary?.totalDue ?? 0), valueClass: 'text-slate-900', status: '' },
        ].map((c) => (
          <Link key={c.label} to={c.status ? `/bursar/payments?tab=students&status=${c.status}` : '/bursar/payments?tab=students'} className="block group">
            <div className="bg-white rounded-xl shadow-sm p-4 transition-all group-hover:shadow-md">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-slate-500">{c.label}</p>
                {c.status && (
                  <span className="inline-flex items-center text-xs font-medium text-sky-600 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    View <ChevronRight size={12} className="ml-0.5" />
                  </span>
                )}
              </div>
              <p className={`text-lg font-bold ${c.valueClass}`}>{c.value}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {!loading && (
          <>
            <PieChartCard title="Student Fee Payment Status" data={paymentStatusData} loading={loading} />

            <div className="bg-white rounded-xl shadow-sm flex flex-col">
              <div className="p-5 border-b border-slate-200">
                <h2 className="text-lg font-semibold text-slate-900">Income vs Expenses</h2>
              </div>
              <div className="p-5 h-72">
                {cashFlowData.length === 0 ? (
                  <div className="h-full flex items-center justify-center">
                    <p className="text-sm text-slate-400">No transaction data yet</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={cashFlowData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="period" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                      <YAxis
                        tick={{ fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v: number) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : v >= 1_000 ? `${Math.round(v / 1_000)}k` : String(v))}
                      />
                      <ReTooltip cursor={{ fill: '#f1f5f9' }} formatter={(value) => fmt(Number(value))} />
                      <ReLegend verticalAlign="bottom" iconType="circle" />
                      <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={56} />
                      <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[6, 6, 0, 0]} maxBarSize={56} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {!loading && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <PiggyBank size={20} className="text-sky-600" /> Budgets
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <select value={filterYear} onChange={(e) => setFilterYear(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 text-sm">
                {[0, 1, 2].map((offset) => { const y = new Date().getFullYear() - offset; return <option key={y} value={y}>{y}</option>; })}
              </select>
              <button onClick={openCreateBudget} className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">
                <Plus size={16} /> Add Budget
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {budgets.map((b) => {
              const pct = b.amount > 0 ? Math.min(Math.round((b.spent / b.amount) * 100), 100) : 0;
              const linked = linkedPayments(b._id);
              return (
                <div key={b._id} className="bg-white rounded-xl shadow-sm p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900 truncate">{b.name}</h3>
                      <p className="text-xs text-slate-500">{b.category} &middot; {b.term} {b.year}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => openEditBudget(b)} className="p-1 text-slate-400 hover:text-sky-600"><Pencil size={14} /></button>
                      <button onClick={() => handleBudgetDelete(b._id)} className="p-1 text-slate-400 hover:text-red-600"><Trash2 size={14} /></button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Spent: {fmt(b.spent)}</span>
                      <span className="font-medium text-slate-900">Budget: {fmt(b.amount)}</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2">
                      <div className={`h-2 rounded-full transition-all ${pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-sky-500'}`} style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-xs text-slate-400 text-right">{pct}% used</p>
                  </div>
                  {linked.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <p className="text-xs font-medium text-slate-500 mb-1">Paid staff ({linked.length}):</p>
                      <div className="space-y-1 max-h-24 overflow-y-auto">
                        {linked.map((p) => (
                          <div key={p._id} className="flex justify-between text-xs text-slate-600">
                            <span>{p.userId?.firstName} {p.userId?.lastName}</span>
                            <span className="font-medium">{fmt(p.amount)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {b.notes && <p className="text-xs text-slate-500">{b.notes}</p>}
                </div>
              );
            })}
            {budgets.length === 0 && (
              <div className="col-span-full text-center text-sm text-slate-500 py-8 bg-white rounded-xl shadow-sm">No budgets for this year</div>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {summary && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Recent Transactions</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left p-3 text-sm font-medium text-slate-500">Date</th>
                    <th className="text-left p-3 text-sm font-medium text-slate-500">Description</th>
                    <th className="text-left p-3 text-sm font-medium text-slate-500">Type</th>
                    <th className="text-right p-3 text-sm font-medium text-slate-500">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {summary.recentTransactions.map((t) => (
                    <tr key={t._id} className="hover:bg-slate-50">
                      <td className="p-3 text-sm text-slate-600">{new Date(t.date).toLocaleDateString()}</td>
                      <td className="p-3 text-sm font-medium text-slate-900">{t.description}</td>
                      <td className="p-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${t.type === 'INCOME' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                          {t.type}
                        </span>
                      </td>
                      <td className="p-3 text-sm text-right font-medium text-slate-900">{fmt(t.amount)}</td>
                    </tr>
                  ))}
                  {summary.recentTransactions.length === 0 && (
                    <tr><td colSpan={4} className="p-4 text-center text-sm text-slate-500">No transactions yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {showBudgetForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editingBudget ? 'Edit Budget' : 'New Budget'}</h2>
              <button onClick={() => setShowBudgetForm(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleBudgetSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                  <input type="text" required value={budgetForm.name} onChange={(e) => setBudgetForm({ ...budgetForm, name: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" placeholder="e.g. Staff Salaries" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                  <select value={budgetForm.category} onChange={(e) => setBudgetForm({ ...budgetForm, category: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Amount</label>
                  <input type="number" required min="0" step="0.01" value={budgetForm.amount} onChange={(e) => setBudgetForm({ ...budgetForm, amount: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Term</label>
                  <select value={budgetForm.term} onChange={(e) => setBudgetForm({ ...budgetForm, term: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    {TERMS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Year</label>
                  <input type="number" required value={budgetForm.year} onChange={(e) => setBudgetForm({ ...budgetForm, year: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Notes (optional)</label>
                  <textarea rows={2} value={budgetForm.notes} onChange={(e) => setBudgetForm({ ...budgetForm, notes: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm resize-none" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowBudgetForm(false)} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200">Cancel</button>
                <button type="submit" disabled={savingBudget} className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50">{savingBudget ? 'Saving...' : editingBudget ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
