import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useCallback } from 'react';
import { api } from '@/services/api.js';
import { useAsync } from '@/hooks/useAsync.js';
import Spinner from '@/components/ui/Spinner.jsx';
import Alert from '@/components/ui/Alert.jsx';
import MetricCard from './components/MetricCard.jsx';
import CaptureList from './components/CaptureList.jsx';
import { dateTime, integer, money, number, percent } from '@/utils/format.js';
export default function StockDetailsPage() {
  const { symbol } = useParams();
  const stockSymbol = symbol || '';
  const loader = useCallback(
    ({ signal } = {}) => api.symbolHistory(stockSymbol, { signal }),
    [stockSymbol],
  );
  const { data, error, loading } = useAsync(loader);
  const rows = data?.rows || [];
  const latest = rows[rows.length - 1];

  if (loading) return <Spinner label="Loading stock history…" />;
  if (error) return <Alert>{error}</Alert>;
  if (!latest) return <div className="empty-state py-12">No stock history available.</div>;

  return (
    <div className="space-y-5">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
      >
        <ArrowLeft size={14} aria-hidden="true" /> Back to dashboard
      </Link>
      <section className="card p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-line pb-4 md:flex-row md:items-end">
          <div>
            <div className="text-xs font-medium text-ink-faint">NSE Equity</div>
            <h1 className="page-title mt-1">{latest.tradingSymbol}</h1>
            <p className="mt-0.5 text-sm text-ink-muted">{latest.symbol}</p>
          </div>
          <div className="text-left md:text-right">
            <div className="num text-3xl font-semibold tracking-tight text-ink">
              {money(latest.ltp)}
            </div>
            <div className="mt-1.5 flex items-center gap-2 md:justify-end">
              <span
                className={`change-pill ${
                  latest.changePercent >= 0 ? 'change-pill-gain' : 'change-pill-loss'
                }`}
              >
                {percent(latest.changePercent)}
              </span>
              <span
                className={`num text-sm font-medium ${
                  latest.changeValue >= 0 ? 'text-gain' : 'text-loss'
                }`}
              >
                {latest.changeValue >= 0 ? '+' : ''}
                {number(latest.changeValue)}
              </span>
            </div>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard label="Previous close" value={money(latest.previousClose)} />
          <MetricCard label="Volume" value={integer(latest.volume)} />
          <MetricCard label="Traded value" value={money(latest.tradedValue)} />
          <MetricCard label="Rank" value={`#${latest.rank}`} />
        </div>
      </section>
      <CaptureList rows={rows} />
      <p className="num text-xs text-ink-faint">Latest capture: {dateTime(latest.capturedAt)}</p>
    </div>
  );
}
