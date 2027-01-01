import { useState } from 'react';
import { Download, TrendingDown, TrendingUp } from 'lucide-react';
import Button from '@/components/ui/Button.jsx';
import Alert from '@/components/ui/Alert.jsx';
import Spinner from '@/components/ui/Spinner.jsx';
import { api } from '@/services/api.js';
import { useHistory } from './hooks/useHistory.js';
import HistoryFilters from './components/HistoryFilters.jsx';
import HistoryTable from './components/HistoryTable.jsx';
import Pagination from './components/Pagination.jsx';

const CATEGORIES = [
  { key: 'gainers', label: 'Gainers', Icon: TrendingUp },
  { key: 'losers', label: 'Losers', Icon: TrendingDown },
];

export default function HistoryPage() {
  const { data, loading, error, filters, update, apply, reset } = useHistory();
  const [exportError, setExportError] = useState('');
  const [exportingFormat, setExportingFormat] = useState('');
  const category = filters.category === 'losers' ? 'losers' : 'gainers';
  const result = data || { rows: [], totalPages: 1, page: 1, total: 0, pageSize: filters.pageSize };
  const pageSize = result.pageSize || filters.pageSize || 50;
  const startRecord = result.total > 0 ? (result.page - 1) * pageSize + 1 : 0;
  const endRecord = Math.min(result.total, startRecord + result.rows.length - 1);

  const handlePageUpdate = (key, value) => {
    update(key, value);
    if (key === 'page') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const exportFile = async (format) => {
    if (exportingFormat) return;
    setExportError('');
    setExportingFormat(format);
    try {
      await api.downloadHistory(format, filters);
    } catch (exportFailure) {
      setExportError(exportFailure.message);
    } finally {
      setExportingFormat('');
    }
  };
  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="page-title">
            {category === 'losers' ? 'Top Losers History' : 'Top Gainers History'}
          </h1>
          <p className="page-description">
            Saved {category === 'losers' ? 'losers' : 'gainers'} snapshots retained according to
            your Settings.
          </p>
        </div>
        <div
          role="tablist"
          aria-label="History category"
          className="inline-flex self-start rounded-lg border border-line bg-subtle/80 p-1 sm:self-auto"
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
                onClick={() => update('category', key)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  active ? activeTone : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Icon size={13} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <HistoryFilters filters={filters} apply={apply} reset={reset} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-[13px] text-ink-muted">
          {result.total > 0 && result.rows.length > 0 ? (
            <>
              Showing{' '}
              <span className="num font-medium text-ink">
                {startRecord.toLocaleString('en-IN')}–{endRecord.toLocaleString('en-IN')}
              </span>{' '}
              of{' '}
              <span className="num font-medium text-ink">
                {result.total.toLocaleString('en-IN')}
              </span>{' '}
              records
            </>
          ) : (
            <>
              <span className="num font-medium text-ink">
                {result.total.toLocaleString('en-IN')}
              </span>{' '}
              records
            </>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => exportFile('csv')}
            disabled={Boolean(exportingFormat)}
            className="h-9 px-3 text-xs"
          >
            <Download size={14} aria-hidden="true" />{' '}
            {exportingFormat === 'csv' ? 'Exporting…' : 'Export CSV'}
          </Button>
          <Button
            onClick={() => exportFile('json')}
            disabled={Boolean(exportingFormat)}
            className="h-9 px-3 text-xs"
          >
            <Download size={14} aria-hidden="true" />{' '}
            {exportingFormat === 'json' ? 'Exporting…' : 'Export JSON'}
          </Button>
        </div>
      </div>
      {error && <Alert>{error}</Alert>}
      {exportError && <Alert>{exportError}</Alert>}
      {loading ? (
        <Spinner label="Loading history…" />
      ) : (
        <HistoryTable
          rows={result.rows}
          emptyMessage={
            category === 'losers'
              ? 'No top losers history matches these filters.'
              : 'No top gainers history matches these filters.'
          }
        />
      )}
      <Pagination page={result.page} totalPages={result.totalPages} update={handlePageUpdate} />
    </div>
  );
}
