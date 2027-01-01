import { Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import Button from '@/components/ui/Button.jsx';
import Card from '@/components/ui/Card.jsx';
import Field from '@/components/ui/Field.jsx';
import Alert from '@/components/ui/Alert.jsx';
import { TOP_N_OPTIONS, THEME_OPTIONS } from '@/config/constants.js';

export default function SettingsForm({ settings, theme, saving, error, success, onSave }) {
  const [form, setForm] = useState(settings);
  useEffect(() => setForm(settings), [settings]);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = (event) => {
    event.preventDefault();
    onSave({ ...form, theme: form.theme || theme });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Card className="divide-y divide-line">
        <div className="space-y-5 p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">Snapshot filters</h2>
          <Field
            label="Top gainers / losers count"
            htmlFor="topN"
            help="Between 5 and 100 stocks saved per category per snapshot."
          >
            <input
              id="topN"
              type="number"
              min="5"
              max="100"
              required
              value={form.topN}
              onChange={(event) => set('topN', event.target.value)}
              className="input num max-w-[180px]"
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            {TOP_N_OPTIONS.map((number) => (
              <button
                type="button"
                key={number}
                onClick={() => set('topN', number)}
                className={`button h-8 px-3 text-xs ${Number(form.topN) === number ? 'button-selected' : 'button-secondary'}`}
              >
                Top {number}
              </button>
            ))}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Minimum price (₹)"
              htmlFor="minPrice"
              help="Include stocks with LTP strictly above this value."
            >
              <input
                id="minPrice"
                type="number"
                min="0"
                step="0.01"
                required
                value={form.minPrice}
                onChange={(event) => set('minPrice', event.target.value)}
                className="input num"
              />
            </Field>
            <Field
              label="History retention (days)"
              htmlFor="historyDays"
              help="Between 1 and 30 days."
            >
              <input
                id="historyDays"
                type="number"
                min="1"
                max="30"
                required
                value={form.historyDays}
                onChange={(event) => set('historyDays', event.target.value)}
                className="input num"
              />
            </Field>
          </div>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">Market schedule</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="field-label">Refresh interval</div>
              <div className="mt-1.5 flex h-10 items-center justify-between rounded-md border border-line bg-subtle/70 px-3 text-sm text-ink">
                <span>Every 5 minutes</span>
                <span className="text-[11px] font-semibold uppercase tracking-wide text-gain">
                  Fixed
                </span>
              </div>
              <p className="field-help">Runs 09:15–15:15 IST on weekdays.</p>
            </div>
            <div>
              <div className="field-label">Market segment</div>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <div className="badge-panel">NSE</div>
                <div className="badge-panel">EQ only</div>
              </div>
              <p className="field-help">NSE equity series instruments.</p>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">Appearance</h2>
          <div>
            <div className="field-label">Theme</div>
            <div
              role="radiogroup"
              aria-label="Theme"
              className="mt-2 inline-flex rounded-lg border border-line bg-subtle/80 p-1"
            >
              {THEME_OPTIONS.map((option) => {
                const selected = (form.theme || theme) === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => set('theme', option)}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      selected ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-4 bg-subtle/40 p-5 sm:p-6">
          {error && <Alert>{error}</Alert>}
          {success && <Alert tone="success">{success}</Alert>}
          <Button type="submit" variant="primary" disabled={saving}>
            <Save size={15} aria-hidden="true" /> {saving ? 'Saving…' : 'Save settings'}
          </Button>
        </div>
      </Card>
    </form>
  );
}
