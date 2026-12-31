import { useState } from 'react';
import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react';
import Alert from '@/components/ui/Alert.jsx';
import Spinner from '@/components/ui/Spinner.jsx';
import { dateTime } from '@/utils/format.js';
import { useMarketData } from './hooks/useMarketData.js';
import MarketClosedState from './components/MarketClosedState.jsx';
import MarketTable from './components/MarketTable.jsx';

const CATEGORIES = [
  { key: 'gainers', label: 'Top Gainers', Icon: TrendingUp },
  { key: 'losers', label: 'Top Losers', Icon: TrendingDown },
];

export default function DashboardPage() {
  const [auto, setAuto] = useState(true);
  const [category, setCategory] = useState('gainers');
  const [sort, setSort] = useState({ key: 'changePercent', direction: 'desc' });
  const { data, loading, error } = useMarketData(auto);

  const selectCategory = (next) => {
    setCategory(next);
    setSort({ key: 'changePercent', direction: next === 'losers' ? 'asc' : 'desc' });
  };

  const gainers = data?.gainers || data?.rows || [];
  const losers = data?.losers || [];
  const rows = category === 'losers' ? losers : gainers;
  const counts = { gainers: gainers.length, losers: losers.length };

  const isOpen = data?.marketOpen === true;
  const statusLabel =
    data?.marketStatus === 'OPEN'
      ? 'Market open'
      : data?.marketStatus === 'CLOSED'
        ? 'Market closed'
        : 'NSE EQ';

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 border-b border-line pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="page-title">
            Top {data?.topN ?? '—'} {category === 'losers' ? 'Losers' : 'Gainers'}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                className={`h-1.5 w-1.5 rounded-full ${isOpen ? 'bg-gain' : 'bg-ink-faint'}`}
                aria-hidden="true"
              />
              {statusLabel}
            </span>
            {data?.minPrice != null && (
              <>
                <span aria-hidden="true" className="text-line">
                  |
                </span>
                <span className="num">LTP &gt; ₹{data.minPrice}</span>
              </>
            )}
            {data?.lastUpdated && (
              <>
                <span aria-hidden="true" className="text-line">
                  |
                </span>
                <span className="num">Updated {dateTime(data.lastUpdated)}</span>
              </>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <div
            role="tablist"
            aria-label="Market mover category"
            className="inline-flex rounded-md border border-line bg-subtle/60 p-0.5"
          >
            {CATEGORIES.map(({ key, label, Icon }) => {
              const active = category === key;
              const activeTone =
                key === 'losers'
                  ? 'bg-surface text-loss shadow-sm ring-1 ring-line'
                  : 'bg-surface text-gain shadow-sm ring-1 ring-line';
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectCategory(key)}
                  className={`inline-flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    active ? activeTone : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Icon size={13} aria-hidden="true" />
                  <span>{label}</span>
                  {data && (
                    <span className="num rounded bg-subtle px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                      {counts[key]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <label className="inline-flex cursor-pointer select-none items-center gap-2 rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink">
            <input
              type="checkbox"
              checked={auto}
              onChange={(event) => setAuto(event.target.checked)}
              className="h-3.5 w-3.5 rounded border-line accent-accent"
            />
            Auto-sync (30s)
          </label>
        </div>
      </div>

      {error && (
        <Alert>
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold">Market data unavailable</div>
              <div>{error}</div>
              {data?.lastUpdated && (
                <div className="mt-1 text-xs opacity-85">Showing last successful update.</div>
              )}
            </div>
          </div>
        </Alert>
      )}

      {data?.stale && !error && (
        <Alert tone="warning">Market data unavailable. Showing last successful update.</Alert>
      )}

      {loading && !data ? (
        <Spinner label="Loading market data…" />
      ) : data?.marketOpen === false ? (
        <MarketClosedState />
      ) : (
        <MarketTable
          rows={rows}
          sort={sort}
          setSort={setSort}
          emptyMessage={
            category === 'losers' ? 'No top losers available.' : 'No top gainers available.'
          }
        />
      )}
    </div>
  );
}
