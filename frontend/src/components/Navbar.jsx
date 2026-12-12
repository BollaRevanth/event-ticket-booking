import { useState } from 'react';
import { ArrowUpRight, LogOut, Ticket } from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import ConfirmModal from './ConfirmModal.jsx';

const navigation = [
  { to: '/events', label: 'Events' },
  { to: '/bookings', label: 'My Bookings' },
  { to: '/admin', label: 'Admin Dashboard', adminOnly: true },
];

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const onRegister = pathname === '/register';

  async function handleLogout() {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      await logout();
      setConfirming(false);
      navigate('/login', { replace: true });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <header className="border-b border-line">
      <div className="mx-auto flex min-h-[74px] max-w-[1440px] flex-wrap items-center justify-between gap-x-4 px-5 sm:px-8 lg:px-12">
        <Link className="focus-ring flex shrink-0 items-center gap-2.5 rounded-lg" to={user ? '/events' : '/login'}>
          <span className="grid size-9 place-items-center rounded-xl bg-accent text-white">
            <Ticket size={20} aria-hidden="true" />
          </span>
          <span className="font-display text-[1.65rem] font-bold tracking-[-0.06em]">Encore</span>
        </Link>
        {user && (
          <nav aria-label="Main navigation" className="order-last flex w-full flex-wrap items-center gap-x-5 gap-y-2 py-3 text-sm font-semibold md:order-none md:w-auto md:py-0 lg:gap-7">
            {navigation.filter(({ adminOnly }) => !adminOnly || user.role === 'ADMIN').map(({ to, label }) => (
              <NavLink key={to} to={to} end className={({ isActive }) => (
                'focus-ring rounded-sm py-1 transition-colors hover:text-accent ' + (isActive ? 'text-accent' : 'text-muted')
              )}>
                {label}
              </NavLink>
            ))}
          </nav>
        )}
        <div className="flex min-h-16 items-center justify-end gap-3 sm:gap-4">
          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-lg bg-line" aria-hidden="true" />
          ) : user ? (
            <>
              <div className="flex items-center gap-2">
                <span className="max-w-[7.5rem] truncate text-sm font-semibold sm:max-w-44" title={user.name}>{user.name}</span>
                <span className="rounded-md bg-accent-soft px-2 py-1 text-[0.66rem] font-bold text-accent">
                  {user.role}
                </span>
              </div>
              <button className="button button-secondary min-h-0 px-2.5 py-2 sm:px-3" type="button"
                onClick={() => { setError(''); setConfirming(true); }}>
                <LogOut size={15} aria-hidden="true" />
                Logout
              </button>
            </>
          ) : (
            <>
              <span className="hidden text-sm text-muted sm:inline">{onRegister ? 'Already a member?' : 'New to Encore?'}</span>
              <Link className="button button-secondary min-h-0 px-3 py-2.5 sm:px-4" to={onRegister ? '/login' : '/register'}>
                {onRegister ? 'Sign in' : 'Create account'}
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      </div>
      {confirming && <ConfirmModal title="Log out of your account?" confirmLabel="Log out"
        loadingLabel="Logging out..." isLoading={pending} error={error}
        onCancel={() => setConfirming(false)} onConfirm={handleLogout} />}
    </header>
  );
}
