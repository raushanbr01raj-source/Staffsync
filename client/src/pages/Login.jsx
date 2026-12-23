import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Sparkles, ShieldCheck, Users, CalendarCheck, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'HR Admin', email: 'hr@staffsync.com', role: 'Full access', color: 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100' },
  { label: 'Manager', email: 'manager@staffsync.com', role: 'Team & training', color: 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100' },
  { label: 'Employee', email: 'employee@staffsync.com', role: 'Self-service', color: 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' },
];

export default function Login() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    department: 'Engineering',
    designation: 'Software Engineer',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register(form);
      }
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email) => {
    setMode('login');
    setForm((prev) => ({ ...prev, email, password: 'password123' }));
    setError('');
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Left Brand Panel */}
      <div className="hidden w-1/2 flex-col justify-between bg-slate-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 shadow-lg shadow-indigo-500/30">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">StaffSync</span>
        </div>

        <div className="max-w-lg space-y-6">
          <span className="inline-flex items-center rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
            Modern MERN Stack HRMS
          </span>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Streamline your workforce from <span className="text-indigo-400">hire to thrive</span>.
          </h1>
          <p className="text-base leading-relaxed text-slate-300">
            One unified platform for HR teams, managers, and employees to manage records,
            attendance, leave approvals, announcements, and team training programs.
          </p>

          <div className="grid grid-cols-3 gap-4 pt-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-800/60 p-4">
              <ShieldCheck className="mb-2 h-5 w-5 text-indigo-400" />
              <p className="text-sm font-bold">Role-Based</p>
              <p className="mt-0.5 text-xs text-slate-400">HR, Manager & Staff</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-800/60 p-4">
              <CalendarCheck className="mb-2 h-5 w-5 text-emerald-400" />
              <p className="text-sm font-bold">Fast Approvals</p>
              <p className="mt-0.5 text-xs text-slate-400">Leave & attendance</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-800/60 p-4">
              <Users className="mb-2 h-5 w-5 text-sky-400" />
              <p className="text-sm font-bold">Connected</p>
              <p className="mt-0.5 text-xs text-slate-400">News & training</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} StaffSync HRMS. Built with MongoDB, Express, React & Node.js.
        </p>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-extrabold text-slate-900">StaffSync</span>
          </div>

          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === 'login'
                ? 'Sign in to access your StaffSync workspace.'
                : 'Register as an employee to get started.'}
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="card space-y-4 p-6">
            {mode === 'register' && (
              <>
                <div>
                  <label className="label">Full Name</label>
                  <input
                    className="input"
                    required
                    placeholder="e.g. Raushan Raj"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Department</label>
                    <select
                      className="input"
                      value={form.department}
                      onChange={(e) => setForm({ ...form, department: e.target.value })}
                    >
                      <option>Engineering</option>
                      <option>Human Resources</option>
                      <option>Design</option>
                      <option>Marketing</option>
                      <option>Sales</option>
                      <option>Finance</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Designation</label>
                    <input
                      className="input"
                      placeholder="Role title"
                      value={form.designation}
                      onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="label">Work Email</label>
              <input
                type="email"
                className="input"
                required
                placeholder="you@staffsync.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div>
              <label className="label">Password</label>
              <input
                type="password"
                className="input"
                required
                minLength={6}
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In to Workspace'
                  : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>

            <p className="text-center text-xs text-slate-500">
              {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                }}
                className="font-semibold text-indigo-600 hover:text-indigo-700"
              >
                {mode === 'login' ? 'Register here' : 'Sign in'}
              </button>
            </p>
          </form>

          {/* Quick Demo Accounts */}
          <div className="space-y-2.5">
            <p className="text-center text-xs font-semibold uppercase tracking-wide text-slate-400">
              Quick Demo Credentials (password: password123)
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className={`rounded-xl border px-2 py-2.5 text-center transition ${acc.color}`}
                >
                  <p className="text-xs font-bold">{acc.label}</p>
                  <p className="text-[10px] opacity-80">{acc.role}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
