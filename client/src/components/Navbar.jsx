import { Link, useLocation, useNavigate } from 'react-router-dom';
import { History, LayoutDashboard, LogOut, Navigation, Radio } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = (path) =>
    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition duration-200 ${
      location.pathname === path
        ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-inset ring-cyan-400/30 shadow-sm shadow-cyan-950/60'
        : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
    }`;

  const initials = (user?.name || 'D')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#050816]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-7">
          <Link to="/dashboard" className="group flex items-center gap-3">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-cyan-500 to-emerald-500 text-slate-950 shadow-lg shadow-cyan-500/25 ring-1 ring-white/20 transition group-hover:scale-105">
              <Navigation className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-white">
                RoutePulse AI
                <Radio className="h-3.5 w-3.5 text-cyan-400" />
              </div>
              <div className="text-[11px] font-medium text-slate-400">
                Delivery &amp; Disruption Optimizer
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-1.5 sm:flex">
            <Link to="/dashboard" className={navLinkClass('/dashboard')}>
              <LayoutDashboard className="h-4 w-4" />
              Command Center
            </Link>
            <Link to="/history" className={navLinkClass('/history')}>
              <History className="h-4 w-4" />
              Dispatch Log
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2.5 rounded-xl border border-slate-800/80 bg-slate-900/70 px-3 py-1.5 md:flex">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/20 text-[11px] font-bold text-cyan-300 ring-1 ring-cyan-400/30">
              {initials}
            </div>
            <div className="text-left leading-tight">
              <div className="text-xs font-semibold text-slate-100">{user?.name}</div>
              <div className="text-[11px] text-slate-400">{user?.email}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="btn-secondary px-3 py-2 text-xs"
            title="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      <div className="flex gap-1.5 border-t border-slate-800/70 px-4 py-2 sm:hidden">
        <Link to="/dashboard" className={navLinkClass('/dashboard')}>
          <LayoutDashboard className="h-4 w-4" />
          Command
        </Link>
        <Link to="/history" className={navLinkClass('/history')}>
          <History className="h-4 w-4" />
          Log
        </Link>
      </div>
    </header>
  );
}
