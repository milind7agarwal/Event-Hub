import { CalendarDays, LogOut, ShieldCheck, Ticket, User as UserIcon } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <NavLink to="/" className="flex items-center gap-2.5 text-slate-900">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight">EventHub</span>
              <span className="hidden text-xs text-slate-500 sm:block">Live Ticket Booking</span>
            </div>
          </NavLink>

          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              <CalendarDays className="h-4 w-4" />
              Discover Events
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass}>
              <Ticket className="h-4 w-4" />
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="h-4 w-4" />
                Admin Console
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <div className="hidden items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 sm:flex">
              <UserIcon className="h-4 w-4 text-slate-500" />
              <span className="text-sm font-medium text-slate-700">{user.name}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                  isAdmin
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {user.role}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      <nav className="flex items-center justify-around border-t border-slate-100 px-2 py-2 md:hidden">
        <NavLink to="/" end className={navLinkClass}>
          <CalendarDays className="h-4 w-4" />
          Events
        </NavLink>
        <NavLink to="/bookings" className={navLinkClass}>
          <Ticket className="h-4 w-4" />
          Bookings
        </NavLink>
        {isAdmin && (
          <NavLink to="/admin" className={navLinkClass}>
            <ShieldCheck className="h-4 w-4" />
            Admin
          </NavLink>
        )}
      </nav>
    </header>
  );
}
