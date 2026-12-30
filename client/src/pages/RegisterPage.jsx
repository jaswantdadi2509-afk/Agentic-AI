import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Lock, Mail, Navigation, Radio, Route, ShieldCheck, User, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const HIGHLIGHTS = [
  {
    icon: Zap,
    title: 'Instant Fleet Scenarios',
    desc: 'Trigger traffic delays (SHP-201), high-value cargo escalations (SHP-203), and delivered rejections (SHP-204).',
  },
  {
    icon: ShieldCheck,
    title: 'Live Database Sync',
    desc: 'Auto-rerouted and dispatcher-approved shipments immediately update status in your DB.',
  },
  {
    icon: Route,
    title: 'Customer-Ready ETA Alerts',
    desc: 'Generate clear, empathetic ETA notifications matched to every routing decision.',
  },
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await register(name, email, password);
      navigate('/dashboard');
    } catch (err) {
      const apiErr = err.response?.data;
      if (apiErr?.details) {
        const firstMsg = Object.values(apiErr.details).flat()[0];
        setError(firstMsg || apiErr.error || 'Registration failed.');
      } else {
        setError(apiErr?.error || 'Unable to create account. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050816] px-4 py-10 sm:px-6 lg:flex lg:items-center lg:justify-center lg:px-8">
      <div className="ai-grid-overlay pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
      <div className="ai-ambient-glows pointer-events-none fixed inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10 mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-800/80 bg-slate-900/70 shadow-2xl shadow-black/50 backdrop-blur-md lg:grid-cols-12">
        {/* Left Brand Panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden border-r border-slate-800/80 bg-gradient-to-br from-slate-900 via-indigo-950/50 to-slate-950 p-10 lg:col-span-6 lg:flex">
          <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-cyan-500 to-emerald-500 text-slate-950 shadow-lg shadow-cyan-500/25 ring-1 ring-white/20">
                <Navigation className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-lg font-bold tracking-tight text-white">
                  RoutePulse AI
                  <Radio className="h-4 w-4 text-cyan-400" />
                </div>
                <div className="text-xs text-slate-400">Dynamic Last-Mile Delivery Optimizer</div>
              </div>
            </div>

            <h2 className="mt-10 text-3xl font-bold leading-tight tracking-tight text-white">
              Launch your AI dispatch command center in seconds.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300/85">
              Create your dispatcher account to monitor live shipments, optimize disruptions,
              and approve high-priority route overrides.
            </p>
          </div>

          <div className="relative z-10 mt-10 space-y-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 backdrop-blur"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{item.title}</div>
                    <div className="mt-0.5 text-xs text-slate-400">{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-6 lg:p-12">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-cyan-500 to-emerald-500 text-slate-950 shadow-lg shadow-cyan-500/25">
              <Navigation className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold text-white">RoutePulse AI</div>
              <div className="text-xs text-slate-400">Delivery &amp; Disruption Optimizer</div>
            </div>
          </div>

          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 ring-1 ring-inset ring-cyan-400/30">
              Create Operator Account
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
              Join RoutePulse AI
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Start optimizing last-mile delivery disruptions with live Gemini reasoning.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="name"
                  type="text"
                  required
                  minLength={2}
                  className="input-field pl-10"
                  placeholder="Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Work Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  className="input-field pl-10"
                  placeholder="dispatcher@fleet.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="input-field pl-10"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-400">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-cyan-400 transition hover:text-cyan-300">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
