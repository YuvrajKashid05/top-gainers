import { useMemo, useState } from 'react';
import { AlertTriangle, Search, TrendingDown, TrendingUp, X } from 'lucide-react';
import Alert from '@/components/ui/Alert.jsx';
import Spinner from '@/components/ui/Spinner.jsx';
import { dateTime } from '@/utils/format.js';
import { useMarketData } from './hooks/useMarketData.js';
import MarketClosedState from './components/MarketClosedState.jsx';
import MarketTable from './components/MarketTable.jsx';

const CATEGORIES = [
  { key: 'gainers', label: 'Gainers', Icon: TrendingUp },
  { key: 'losers', label: 'Losers', Icon: TrendingDown },
];

export default function DashboardPage() {
  const [auto, setAuto] = useState(true);
  const [category, setCategory] = useState('gainers');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ key: 'changePercent', direction: 'desc' });
  const { data, loading, error } = useMarketData(auto);

  const selectCategory = (next) => {
    setCategory(next);
    setSort({ key: 'changePercent', direction: next === 'losers' ? 'asc' : 'desc' });
  };

  const gainers = useMemo(() => data?.gainers || [], [data]);
  const losers = useMemo(() => data?.losers || [], [data]);
  const baseRows = category === 'losers' ? losers : gainers;
  const counts = { gainers: gainers.length, losers: losers.length };

  const rows = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return baseRows;
    return baseRows.filter(
      (row) =>
        row.tradingSymbol?.toLowerCase().includes(trimmed) ||
        row.symbol?.toLowerCase().includes(trimmed) ||
        row.companyName?.toLowerCase().includes(trimmed),
    );
  }, [baseRows, query]);

  const isOpen = data?.marketOpen === true;
  const statusLabel =
    data?.marketStatus === 'OPEN'
      ? 'Market open'
      : data?.marketStatus === 'CLOSED'
        ? 'Market closed'
        : 'NSE EQ';

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 border-b border-line pb-4 sm:grid-rows-[auto_auto] sm:items-end sm:gap-x-4 sm:gap-y-1">
        <h1 className="page-title col-start-1 row-start-1">
          Top {data?.topN ?? '—'} {category === 'losers' ? 'Losers' : 'Gainers'}
        </h1>
        <div className="col-span-2 row-start-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-ink-muted sm:col-span-1 sm:col-start-1 sm:row-start-2">
          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
            <span
              className={`h-2 w-2 rounded-full ${isOpen ? 'bg-gain' : 'bg-ink-faint/60'}`}
              aria-hidden="true"
            />
            {statusLabel}
          </span>
          {data?.minPrice != null && (
            <>
              <span aria-hidden="true" className="text-line">
                ·
              </span>
              <span className="num">Above ₹{data.minPrice}</span>
            </>
          )}
          {data?.lastUpdated && (
            <>
              <span aria-hidden="true" className="text-line">
                ·
              </span>
              <span className="num text-ink-faint">Updated {dateTime(data.lastUpdated)}</span>
            </>
          )}
        </div>
        <div className="contents sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:flex sm:items-center sm:gap-2.5 sm:self-end">
          <div
            role="tablist"
            aria-label="Market mover category"
            className="col-span-2 row-start-3 mt-2.5 flex w-full rounded-lg border border-line bg-subtle/80 p-1 sm:mt-0 sm:inline-flex sm:w-auto"
          >
            {CATEGORIES.map(({ key, label, Icon }) => {
              const active = category === key;
              const activeTone =
                key === 'losers'
                  ? 'bg-surface text-loss shadow-sm'
                  : 'bg-surface text-gain shadow-sm';
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectCategory(key)}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:flex-initial ${
                    active ? activeTone : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Icon size={13} aria-hidden="true" />
                  <span>{label}</span>
                  {data && (
                    <span className="num text-[11px] font-medium text-ink-faint">
                      {counts[key]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={auto}
            aria-label="Auto-sync every 30 seconds"
            onClick={() => setAuto((current) => !current)}
            className={`col-start-2 row-start-1 inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:h-9 sm:gap-2 sm:px-3 ${
              auto
                ? 'border-accent-border bg-accent-soft text-accent'
                : 'border-line bg-surface text-ink-muted hover:text-ink'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${auto ? 'bg-accent' : 'bg-ink-faint/50'}`}
              aria-hidden="true"
            />
            <span>
              Auto-sync<span className="hidden sm:inline"> 30s</span>
            </span>
          </button>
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
        <div className="space-y-3">
          {baseRows.length > 0 && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-2.5">
              <div className="relative w-full sm:max-w-xs">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Filter by symbol or company…"
                  aria-label="Filter stocks"
                  className="input h-9 pl-9 pr-8 text-[13px]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear filter"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-faint hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
              {query.trim() && (
                <span className="num text-xs text-ink-muted">
                  Showing {rows.length} of {baseRows.length}
                </span>
              )}
            </div>
          )}
          <MarketTable
            rows={rows}
            sort={sort}
            setSort={setSort}
            emptyMessage={
              query.trim()
                ? `No stocks match "${query.trim()}".`
                : category === 'losers'
                  ? 'No top losers available.'
                  : 'No top gainers available.'
            }
          />
        </div>
      )}
    </div>
  );
}
