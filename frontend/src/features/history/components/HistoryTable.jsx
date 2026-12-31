import DataTable from '@/components/ui/DataTable.jsx';
import { dateTime, integer, money, percent } from '@/utils/format.js';

const columns = [
  {
    key: 'rank',
    label: '#',
    align: 'right',
    headerClassName: 'w-12',
    cellClassName: 'num text-xs text-ink-faint',
    render: (r) => r.rank,
  },
  {
    key: 'symbol',
    label: 'Symbol',
    align: 'left',
    cellClassName: 'font-semibold text-ink',
    render: (r) => r.tradingSymbol,
  },
  {
    key: 'ltp',
    label: 'LTP',
    align: 'right',
    cellClassName: 'num font-medium text-ink',
    render: (r) => money(r.ltp),
  },
  {
    key: 'changePercent',
    label: 'Chg %',
    align: 'right',
    cellClassName: 'num',
    render: (r) => (
      <span className={r.changePercent >= 0 ? 'font-semibold text-gain' : 'font-semibold text-loss'}>
        {percent(r.changePercent)}
      </span>
    ),
  },
  {
    key: 'volume',
    label: 'Volume',
    align: 'right',
    cellClassName: 'num text-ink-muted',
    render: (r) => integer(r.volume),
  },
  {
    key: 'tradedValue',
    label: 'Value',
    align: 'right',
    cellClassName: 'num text-ink-muted',
    render: (r) => money(r.tradedValue),
  },
  {
    key: 'topNAtCapture',
    label: 'Top N',
    align: 'right',
    cellClassName: 'num text-ink-muted',
    render: (r) => r.topNAtCapture,
  },
  {
    key: 'capturedAt',
    label: 'Captured',
    align: 'right',
    cellClassName: 'num text-xs text-ink-faint',
    render: (r) => dateTime(r.capturedAt),
  },
];

export default function HistoryTable({ rows, emptyMessage = 'No history matches these filters.' }) {
  return (
    <DataTable
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.id}
      emptyMessage={emptyMessage}
    />
  );
}
