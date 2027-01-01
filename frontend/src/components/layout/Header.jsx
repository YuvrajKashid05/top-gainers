import { LogOut, Moon, Sun } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/app/AuthGate.jsx';
import { useTheme } from '@/context/ThemeContext.jsx';

const nav = [
  { to: '/', label: 'Dashboard' },
  { to: '/history', label: 'History' },
  { to: '/settings', label: 'Settings' },
];

export default function Header() {
  const { isAuthenticated, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleTheme = () => setTheme(isDark ? 'light' : 'dark');

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
      <div className="mx-auto flex h-14 max-w-[1440px] items-stretch gap-4 px-4 sm:gap-7 sm:px-6 lg:px-8">
        <NavLink to="/" className="flex shrink-0 items-center gap-2 text-ink">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-accent text-xs font-semibold text-white dark:text-[#101318]">
            N
          </span>
          <span className="hidden text-sm font-semibold tracking-tight sm:inline">NSE Movers</span>
        </NavLink>
        <nav aria-label="Primary" className="flex items-stretch gap-5 sm:gap-6">
          {nav.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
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
        <div className="ml-auto flex items-center gap-1.5 self-center">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>
          {isAuthenticated && (
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-ink-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              onClick={signOut}
            >
              <LogOut size={14} aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
