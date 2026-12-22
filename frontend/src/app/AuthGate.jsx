import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
      <main className="mx-auto max-w-lg px-4 py-20">
        <Alert>{statusError}</Alert>
        <Button className="mt-4" variant="primary" onClick={retry}>
          Retry
        </Button>
      </main>
    );
  }

  if (authRequired === null) return <Spinner label="Connecting…" />;

  return (
    <main className="mx-auto max-w-md px-4 py-20">
      <Card className="space-y-5 p-6">
        <div>
          <h1 className="page-title">Sign in</h1>
          <p className="page-description">Sign in to access your market dashboard.</p>
        </div>
        {loginError && <Alert>{loginError}</Alert>}
        <form className="space-y-4" onSubmit={submit}>
          <Field label="Username" htmlFor="auth-username">
            <input
              id="auth-username"
              className="input"
              autoComplete="username"
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </Field>
          <Field label="Password" htmlFor="auth-password">
            <input
              id="auth-password"
              className="input"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          <Button className="w-full" variant="primary" type="submit" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </Card>
    </main>
  );
}
