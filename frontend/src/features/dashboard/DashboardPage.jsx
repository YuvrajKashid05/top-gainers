import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import Alert from '@/components/ui/Alert.jsx';
import Spinner from '@/components/ui/Spinner.jsx';
import { dateTime } from '@/utils/format.js';
import { useMarketData } from './hooks/useMarketData.js';
import MarketClosedState from './components/MarketClosedState.jsx';
import MarketTable from './components/MarketTable.jsx';

export default function DashboardPage() {
  const [auto, setAuto] = useState(true);
  const [sort, setSort] = useState({ key: 'changePercent', direction: 'desc' });
  const { data, loading, error } = useMarketData(auto);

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
          <h1 className="page-title">Top {data?.topN ?? '—'} Gainers</h1>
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
        <label className="inline-flex cursor-pointer select-none items-center gap-2 self-start rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink sm:self-auto">
          <input
            type="checkbox"
            checked={auto}
            onChange={(event) => setAuto(event.target.checked)}
            className="h-3.5 w-3.5 rounded border-line accent-accent"
          />
          Auto-sync (30s)
        </label>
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
        <MarketTable rows={data?.rows || []} sort={sort} setSort={setSort} />
      )}
    </div>
  );
}
