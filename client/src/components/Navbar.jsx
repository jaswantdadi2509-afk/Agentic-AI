import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  History,
  LayoutDashboard,
  LogOut,
  Moon,
  Navigation,
  Radio,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = (path) => {
    const active = location.pathname.toLowerCase() === path.toLowerCase();
    return `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition duration-200 ${
      active
        ? 'bg-cyan-500/15 text-cyan-700 ring-1 ring-inset ring-cyan-500/30 dark:text-cyan-300 dark:ring-cyan-400/30'
        : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
    }`;
  };

  const initials = (user?.name || 'D')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#050816]/80">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-7">
          <Link to="/Dashboard" className="group flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-cyan-500 to-emerald-500 text-slate-950 shadow-md shadow-cyan-500/20 ring-1 ring-white/20 transition group-hover:scale-105">
              <Navigation className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                RoutePulse AI
                <Radio className="h-3.5 w-3.5 text-cyan-500 dark:text-cyan-400" />
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Smart Mobility Optimizer
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-1.5 sm:flex">
            <Link to="/Dashboard" className={navLinkClass('/Dashboard')}>
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
            <Link to="/History" className={navLinkClass('/History')}>
              <History className="h-4 w-4" />
              History
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-secondary px-2.5 py-2"
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-600" />}
          </button>

          <div className="hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-100/80 px-3 py-1.5 dark:border-slate-800/80 dark:bg-slate-900/70 md:flex">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/20 text-[11px] font-bold text-cyan-700 ring-1 ring-cyan-500/30 dark:text-cyan-300 dark:ring-cyan-400/30">
              {initials}
            </div>
            <div className="text-left leading-tight">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{user?.name}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{user?.email}</div>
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

      {/* Mobile nav */}
      <div className="flex gap-1.5 border-t border-slate-200/70 px-4 py-2 dark:border-slate-800/70 sm:hidden">
        <Link to="/Dashboard" className={navLinkClass('/Dashboard')}>
          <LayoutDashboard className="h-4 w-4" />
          Dashboard
        </Link>
        <Link to="/History" className={navLinkClass('/History')}>
          <History className="h-4 w-4" />
          History
        </Link>
      </div>
    </header>
  );
}
