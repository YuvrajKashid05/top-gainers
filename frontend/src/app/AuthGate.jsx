import { useEffect, useState } from 'react';
import Alert from '@/components/ui/Alert.jsx';
import Button from '@/components/ui/Button.jsx';
import Card from '@/components/ui/Card.jsx';
import Field from '@/components/ui/Field.jsx';
import Spinner from '@/components/ui/Spinner.jsx';
import { api } from '@/services/api.js';

const TOKEN_KEY = 'market-auth-token';

export default function AuthGate({ children }) {
  const [authRequired, setAuthRequired] = useState(null);
  const [statusError, setStatusError] = useState('');
  const [token, setToken] = useState(() => window.sessionStorage.getItem(TOKEN_KEY) || '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .authStatus()
      .then((status) => {
        if (active) {
          if (typeof status.authRequired !== 'boolean') {
            throw new Error('Backend returned an invalid authentication status.');
          }
          setAuthRequired(status.authRequired);
          setStatusError('');
        }
      })
      .catch((error) => {
        if (active) setStatusError(error.message);
      });
    const signOut = () => {
      window.sessionStorage.removeItem(TOKEN_KEY);
      setToken('');
    };
    window.addEventListener('market-auth-required', signOut);
    window.addEventListener('market-sign-out', signOut);
    return () => {
      active = false;
      window.removeEventListener('market-auth-required', signOut);
      window.removeEventListener('market-sign-out', signOut);
    };
  }, []);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setLoginError('');
    try {
      const result = await api.login(username, password);
      window.sessionStorage.setItem(TOKEN_KEY, result.token);
      setToken(result.token);
      setPassword('');
    } catch (error) {
      setLoginError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (statusError) {
    return (
      <main className="mx-auto max-w-lg px-4 py-20">
        <Alert>{statusError}</Alert>
        <Button className="mt-4" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </main>
    );
  }
  if (authRequired === null) return <Spinner label="Connecting…" />;
  if (!authRequired) return children;
  if (token) return children;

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
