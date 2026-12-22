import { LogOut } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/app/AuthGate.jsx';

const nav = [
  { to: '/', label: 'Dashboard' },
  { to: '/history', label: 'History' },
  { to: '/settings', label: 'Settings' },
];

export default function Header() {
  const { isAuthenticated, signOut } = useAuth();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-[1440px] items-stretch gap-6 px-4 sm:px-6 lg:px-8">
        <div className="flex shrink-0 items-center border-r border-line pr-5">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-ink">
            NSE <span className="text-ink-faint">EQ</span>
          </span>
        </div>
        <nav aria-label="Primary" className="flex items-stretch gap-5">
          {nav.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `inline-flex items-center border-b-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-accent text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        {isAuthenticated && (
          <button
            type="button"
            className="ml-auto inline-flex items-center gap-1.5 self-center rounded-md px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            onClick={signOut}
          >
            <LogOut size={14} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        )}
      </div>
    </header>
  );
}
