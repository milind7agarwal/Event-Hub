import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck2, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPassword: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    setSubmitting(true);
    try {
      await login(demoEmail, demoPassword);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl lg:grid-cols-2">
        {/* Left Hero Panel */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-8 text-white sm:p-10">
          <div>
            <div className="mb-8 inline-flex items-center gap-2.5 rounded-2xl bg-white/15 px-4 py-2 backdrop-blur-xs">
              <Ticket className="h-5 w-5" />
              <span className="font-bold tracking-tight">EventHub</span>
            </div>

            <h1 className="mb-4 text-3xl font-extrabold leading-tight sm:text-4xl">
              Discover live experiences. Reserve your seat in seconds.
            </h1>
            <p className="text-indigo-100">
              Browse concerts, tech conferences, sports championships, and theatre shows with
              real-time seat availability and instant booking management.
            </p>
          </div>

          <div className="mt-10 space-y-4">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-white/15 p-2">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="font-semibold">Instant Seat Locking</p>
                <p className="text-xs text-indigo-100/90">
                  Atomic transactions ensure every seat count stays accurate.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-white/15 p-2">
                <CalendarCheck2 className="h-4 w-4" />
              </div>
              <div>
                <p className="font-semibold">Flexible Cancellation</p>
                <p className="text-xs text-indigo-100/90">
                  Cancel anytime before an event begins and restore seats automatically.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-white/15 p-2">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="font-semibold">Admin Event Console</p>
                <p className="text-xs text-indigo-100/90">
                  Role-based management for publishing events and expanding capacity.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 sm:p-10">
          <div className="mb-6 flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
          </div>

          <h2 className="mb-1 text-2xl font-bold text-slate-900">
            {mode === 'login' ? 'Welcome back' : 'Join EventHub'}
          </h2>
          <p className="mb-6 text-sm text-slate-500">
            {mode === 'login'
              ? 'Enter your credentials to explore upcoming events.'
              : 'Create a free account to book tickets.'}
          </p>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  placeholder="Alex Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium text-slate-700">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>

          <div className="mt-7 border-t border-slate-100 pt-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quick Demo Access
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => quickLogin('user@eventhub.com', 'User@123')}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left transition hover:border-indigo-300 hover:bg-indigo-50/50"
              >
                <p className="text-xs font-bold text-slate-800">Demo User</p>
                <p className="text-[11px] text-slate-500">user@eventhub.com</p>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => quickLogin('admin@eventhub.com', 'Admin@123')}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left transition hover:border-indigo-300 hover:bg-indigo-50/50"
              >
                <p className="text-xs font-bold text-indigo-700">Demo Admin</p>
                <p className="text-[11px] text-slate-500">admin@eventhub.com</p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
