import { useState } from 'react';
import { Download } from 'lucide-react';
import Button from '@/components/ui/Button.jsx';
import Alert from '@/components/ui/Alert.jsx';
import Spinner from '@/components/ui/Spinner.jsx';
import { api } from '@/services/api.js';
import { useHistory } from './hooks/useHistory.js';
import HistoryFilters from './components/HistoryFilters.jsx';
import HistoryTable from './components/HistoryTable.jsx';
import Pagination from './components/Pagination.jsx';

export default function HistoryPage() {
  const { data, loading, error, filters, update, apply, reset } = useHistory();
  const [exportError, setExportError] = useState('');
  const result = data || { rows: [], totalPages: 1, page: 1, total: 0 };
  const exportFile = async (format) => {
    setExportError('');
    try {
      await api.downloadHistory(format, filters);
    } catch (exportFailure) {
      setExportError(exportFailure.message);
    }
  };
  return (
    <div className="space-y-5">
      <div className="border-b border-line pb-4">
        <h1 className="page-title">History</h1>
        <p className="page-description">
          Saved Top N snapshots retained according to your Settings configuration.
        </p>
      </div>
      <HistoryFilters filters={filters} apply={apply} reset={reset} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-medium text-ink-muted">
          <span className="num text-ink">{result.total.toLocaleString('en-IN')}</span> records
        </div>
        <div className="flex gap-2">
          <Button onClick={() => exportFile('csv')} className="h-9 px-3 text-xs">
            <Download size={14} aria-hidden="true" /> Export CSV
          </Button>
          <Button onClick={() => exportFile('json')} className="h-9 px-3 text-xs">
            <Download size={14} aria-hidden="true" /> Export JSON
          </Button>
        </div>
      </div>
      {error && <Alert>{error}</Alert>}
      {exportError && <Alert>{exportError}</Alert>}
      {loading ? <Spinner label="Loading history…" /> : <HistoryTable rows={result.rows} />}
      <Pagination page={result.page} totalPages={result.totalPages} update={update} />
    </div>
  );
}
