import AppRouter from './router.jsx';
import AuthGate from './AuthGate.jsx';

export default function App() {
  return (
    <AuthGate>
      <AppRouter />
    </AuthGate>
  );
}
