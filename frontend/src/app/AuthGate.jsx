import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import Alert from '@/components/ui/Alert.jsx';
import Button from '@/components/ui/Button.jsx';
import Card from '@/components/ui/Card.jsx';
import Field from '@/components/ui/Field.jsx';
import Spinner from '@/components/ui/Spinner.jsx';
import { api } from '@/services/api.js';

const TOKEN_KEY = 'market-auth-token';
const AuthContext = createContext({ isAuthenticated: false, signOut: () => {} });

export function useAuth() {
  return useContext(AuthContext);
}

export default function AuthGate({ children }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || '');
  const [authRequired, setAuthRequired] = useState(null);
  const [statusError, setStatusError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const signOut = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken('');
    setAuthRequired(true);
    setStatusError('');
  }, []);

  useEffect(() => {
    const handleAuthRequired = () => signOut();
    window.addEventListener('market-auth-required', handleAuthRequired);
    window.addEventListener('market-sign-out', handleAuthRequired);
    return () => {
      window.removeEventListener('market-auth-required', handleAuthRequired);
      window.removeEventListener('market-sign-out', handleAuthRequired);
    };
  }, [signOut]);

  useEffect(() => {
    // When a session token already exists, render the app immediately on refresh
    // instead of blocking on /api/health. Expired/invalid tokens trigger 401 -> signOut().
    if (token || authRequired !== null) return undefined;

    let active = true;
    api
      .authStatus()
      .then((status) => {
        if (!active) return;
        if (typeof status.authRequired !== 'boolean') {
          throw new Error('Backend returned an invalid authentication status.');
        }
        setAuthRequired(status.authRequired);
        setStatusError('');
      })
      .catch((error) => {
        if (active) setStatusError(error.message || 'Unable to connect to the backend.');
      });
    return () => {
      active = false;
    };
  }, [token, authRequired, attempt]);

  const contextValue = useMemo(
    () => ({ isAuthenticated: Boolean(token), signOut }),
    [token, signOut],
  );

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setLoginError('');
    try {
      const result = await api.login(username, password);
      sessionStorage.setItem(TOKEN_KEY, result.token);
      setToken(result.token);
      setAuthRequired(true);
      setPassword('');
    } catch (error) {
      setLoginError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  function retry() {
    setStatusError('');
    setAttempt((current) => current + 1);
  }

  if (token || authRequired === false) {
    return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
  }

  if (statusError) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
              NSE Top Gainers
            </p>
            <h1 className="page-title mt-1">Unable to connect</h1>
          </div>
          <Alert>{statusError}</Alert>
          <Button variant="primary" onClick={retry}>
            Retry connection
          </Button>
        </div>
      </main>
    );
  }

  if (authRequired === null) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <Spinner label="Connecting…" />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-[380px]">
        <div className="mb-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
            NSE Top Gainers
          </p>
          <h1 className="page-title mt-1">Sign in</h1>
          <p className="page-description">Enter your credentials to view market snapshots.</p>
        </div>
        <Card className="p-5 sm:p-6">
          {loginError && (
            <div className="mb-4">
              <Alert>{loginError}</Alert>
            </div>
          )}
          <form className="space-y-4" onSubmit={submit}>
            <Field label="Username" htmlFor="auth-username">
              <input
                id="auth-username"
                className="input"
                autoComplete="username"
                autoFocus
                required
                value={username}
                onChange={(event) => setUsername(event.target.value)}
              />
            </Field>
            <Field label="Password" htmlFor="auth-password">
              <div className="relative">
                <input
                  id="auth-password"
                  className="input pr-10"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-ink-faint transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                >
                  {showPassword ? (
                    <EyeOff size={16} aria-hidden="true" />
                  ) : (
                    <Eye size={16} aria-hidden="true" />
                  )}
                </button>
              </div>
            </Field>
            <Button className="w-full" variant="primary" type="submit" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
