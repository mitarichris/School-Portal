import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { GraduationCap, Mail, Lock, CheckCircle2, ShieldCheck } from 'lucide-react';
import PasswordInput from '../../components/common/PasswordInput';

const features = [
  { title: 'Academic records', subtitle: 'Results, marks & report cards in one place' },
  { title: 'Timetables & courses', subtitle: 'Planned, managed and always up to date' },
  { title: 'Attendance tracking', subtitle: 'Student and teacher attendance, daily' },
  { title: 'Parent communication', subtitle: 'Announcements that reach every parent' },
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const user = await login(email.trim(), password);
      navigate(`/${user.role.toLowerCase()}/dashboard`);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error?.response?.data?.message || 'Login failed. Check your email and password.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-950 via-blue-900 to-sky-900 relative overflow-hidden flex items-center justify-center p-4 lg:p-8">
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-sky-500/20 rounded-full blur-3xl" />
      <div className="absolute -bottom-40 -right-24 w-[28rem] h-[28rem] bg-blue-400/20 rounded-full blur-3xl" />
      <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-sky-300/10 rounded-full blur-2xl" />

      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden grid lg:grid-cols-2 relative z-10">
        <div className="hidden lg:flex flex-col justify-between p-10 bg-gradient-to-br from-blue-950 via-blue-900 to-sky-900 text-white">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-white/10 border border-white/20 rounded-xl flex items-center justify-center">
                <GraduationCap size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold leading-tight">SchoolHub</h2>
                <p className="text-sm text-sky-300">School Management Platform</p>
              </div>
            </div>
            <p className="mt-8 text-2xl font-semibold leading-snug">
              Everything your school needs to run smoothly, in one place.
            </p>
            <ul className="mt-8 space-y-4">
              {features.map((f) => (
                <li key={f.title} className="flex items-start gap-3">
                  <CheckCircle2 size={20} className="text-sky-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium">{f.title}</p>
                    <p className="text-sm text-sky-300">{f.subtitle}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <p className="flex items-center gap-2 text-sm text-sky-300">
            <ShieldCheck size={16} /> Secure access for staff, students & parents
          </p>
        </div>

        <div className="p-8 sm:p-12">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-11 h-11 bg-sky-600 rounded-xl flex items-center justify-center">
              <GraduationCap size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 leading-tight">SchoolHub</h2>
              <p className="text-sm text-slate-500">School Management Platform</p>
            </div>
          </div>

          <h1 className="text-2xl font-bold text-slate-900">Welcome back</h1>
          <p className="text-slate-500 mt-1 mb-8">Sign in to continue to your account</p>

          {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input id="email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} required autoFocus
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
                  placeholder="you@school.com" />
              </div>
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 z-10" />
                <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} required
                  id="password" placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none" />
              </div>
            </div>
            <button type="submit" disabled={submitting}
              className="w-full py-2.5 bg-sky-600 text-white rounded-lg font-medium hover:bg-sky-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed">
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-500">
            Accounts are provisioned by the school administrator.
          </p>
        </div>
      </div>
    </div>
  );
}
