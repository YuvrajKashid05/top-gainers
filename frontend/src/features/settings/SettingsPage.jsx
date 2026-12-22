import { useEffect } from 'react';
import { useTheme } from '@/context/ThemeContext.jsx';
import Alert from '@/components/ui/Alert.jsx';
import Spinner from '@/components/ui/Spinner.jsx';
import { useSettings } from './hooks/useSettings.js';
import SettingsForm from './components/SettingsForm.jsx';
export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { data, loading, error, saving, message, saveError, save } = useSettings(setTheme);
  useEffect(() => {
    if (data?.settings?.theme) setTheme(data.settings.theme);
  }, [data?.settings?.theme, setTheme]);
  if (loading) return <Spinner label="Loading settings…" />;
  const settings = data?.settings || {
    topN: 20,
    minPrice: 20,
    historyDays: 5,
    refreshInterval: 5,
    theme,
  };
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="border-b border-line pb-4">
        <h1 className="page-title">Settings</h1>
        <p className="page-description">
          Persisted in PostgreSQL and applied on the next 5-minute snapshot.
        </p>
      </div>
      {error ? (
        <Alert>{error}</Alert>
      ) : (
        <SettingsForm
          settings={settings}
          theme={theme}
          saving={saving}
          error={saveError}
          success={message}
          onSave={save}
        />
      )}
    </div>
  );
}
