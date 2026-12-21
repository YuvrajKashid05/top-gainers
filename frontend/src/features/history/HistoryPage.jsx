import { useState } from 'react';
import { Download } from 'lucide-react';
import Card from '@/components/ui/Card.jsx';
import Button from '@/components/ui/Button.jsx';
import Alert from '@/components/ui/Alert.jsx';
import Spinner from '@/components/ui/Spinner.jsx';
import { api } from '@/services/api.js';
import { useHistory } from './hooks/useHistory.js';
import HistoryFilters from './components/HistoryFilters.jsx';
import HistoryTable from './components/HistoryTable.jsx';
import Pagination from './components/Pagination.jsx';

export default function HistoryPage() {
  const { data, loading, error, filters, update } = useHistory();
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
      <div>
        <h1 className="page-title">History</h1>
        <p className="page-description">
          Saved Top N snapshots retained according to the Settings page.
        </p>
      </div>
      <HistoryFilters filters={filters} update={update} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm text-slate-500">{result.total.toLocaleString('en-IN')} records</div>
        <div className="flex gap-2">
          <Button onClick={() => exportFile('csv')}>
            <Download size={15} aria-hidden="true" /> CSV
          </Button>
          <Button onClick={() => exportFile('json')}>
            <Download size={15} aria-hidden="true" /> JSON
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
