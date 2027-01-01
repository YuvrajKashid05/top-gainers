import { Link } from 'react-router-dom';
import DataTable from '@/components/ui/DataTable.jsx';
import { compactMoney, compactVolume, dateTime, integer, money, percent } from '@/utils/format.js';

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
    headerClassName: 'sticky-col',
    cellClassName: 'sticky-col font-semibold text-ink shadow-[1px_0_0_rgb(var(--border-line)/0.6)]',
    render: (r) => (
      <Link
        to={`/stock/${encodeURIComponent(r.tradingSymbol || r.symbol)}`}
        className="hover:text-accent hover:underline"
      >
        {r.tradingSymbol}
      </Link>
    ),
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
      <span
        className={`change-pill ${r.changePercent >= 0 ? 'change-pill-gain' : 'change-pill-loss'}`}
      >
        {percent(r.changePercent)}
      </span>
    ),
  },
  {
    key: 'volume',
    label: 'Volume',
    align: 'right',
    cellClassName: 'num text-ink-muted',
    render: (r) => <span title={integer(r.volume)}>{compactVolume(r.volume)}</span>,
  },
  {
    key: 'tradedValue',
    label: 'Value',
    align: 'right',
    cellClassName: 'num text-ink-muted',
    render: (r) => <span title={money(r.tradedValue)}>{compactMoney(r.tradedValue)}</span>,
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
      tableClassName="min-w-[720px]"
      getRowKey={(row) => row.id}
      emptyMessage={emptyMessage}
    />
  );
}
