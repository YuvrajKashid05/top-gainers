import { memo, useCallback, useMemo } from 'react';
import { ExternalLink } from 'lucide-react';
import DataTable from '@/components/ui/DataTable.jsx';
import { getAngelOneStockUrl } from '@/utils/angelOne.js';
import {
  compactMoney,
  compactVolume,
  integer,
  money,
  number,
  percent,
  shortTime,
} from '@/utils/format.js';

const columns = [
  {
    key: 'rank',
    label: '#',
    align: 'right',
    headerClassName: 'w-12',
    cellClassName: 'num text-xs text-ink-faint',
    render: (row) => row.rank,
  },
  {
    key: 'symbol',
    label: 'Symbol',
    align: 'left',
    headerClassName: 'sticky-col',
    cellClassName:
      'sticky-col min-w-[170px] max-w-[230px] shadow-[1px_0_0_rgb(var(--border-line)/0.6)]',
    render: (row) => {
      const angelUrl = getAngelOneStockUrl(row);
      return (
        <div className="leading-snug">
          {angelUrl ? (
            <a
              href={angelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1 font-semibold text-ink transition-colors hover:text-accent hover:underline"
              title={`Open ${row.tradingSymbol} (NSE EQ) in Angel One`}
              aria-label={`Open ${row.tradingSymbol} (NSE EQ) in Angel One`}
            >
              <span>{row.tradingSymbol}</span>
              <ExternalLink
                size={12}
                className="shrink-0 opacity-0 transition-opacity group-hover:opacity-70 group-focus-visible:opacity-70"
                aria-hidden="true"
              />
            </a>
          ) : (
            <div className="font-semibold text-ink">{row.tradingSymbol}</div>
          )}
          <div className="truncate text-xs text-ink-faint">{row.companyName || row.symbol}</div>
        </div>
      );
    },
  },
  {
    key: 'ltp',
    label: 'LTP',
    align: 'right',
    sortable: true,
    cellClassName: 'num font-medium text-ink',
    render: (row) => money(row.ltp),
  },
  {
    key: 'changeValue',
    label: 'Chg',
    align: 'right',
    sortable: true,
    cellClassName: 'num',
    render: (row) => (
      <span className={row.changeValue >= 0 ? 'text-gain' : 'text-loss'}>
        {row.changeValue >= 0 ? '+' : ''}
        {number(row.changeValue)}
      </span>
    ),
  },
  {
    key: 'changePercent',
    label: 'Chg %',
    align: 'right',
    sortable: true,
    cellClassName: 'num',
    render: (row) => (
      <span
        className={`change-pill ${row.changePercent >= 0 ? 'change-pill-gain' : 'change-pill-loss'}`}
      >
        {percent(row.changePercent)}
      </span>
    ),
  },
  {
    key: 'volume',
    label: 'Volume',
    align: 'right',
    sortable: true,
    cellClassName: 'num text-ink-muted',
    render: (row) => <span title={integer(row.volume)}>{compactVolume(row.volume)}</span>,
  },
  {
    key: 'tradedValue',
    label: 'Value',
    align: 'right',
    sortable: true,
    cellClassName: 'num text-ink-muted',
    render: (row) => <span title={money(row.tradedValue)}>{compactMoney(row.tradedValue)}</span>,
  },
  {
    key: 'highPrice',
    label: 'High',
    align: 'right',
    sortable: true,
    cellClassName: 'num text-ink-muted',
    render: (row) => money(row.highPrice),
  },
  {
    key: 'lowPrice',
    label: 'Low',
    align: 'right',
    sortable: true,
    cellClassName: 'num text-ink-muted',
    render: (row) => money(row.lowPrice),
  },
  {
    key: 'weekHigh52',
    label: '52W High',
    align: 'right',
    sortable: true,
    cellClassName: 'num text-ink-muted',
    render: (row) => money(row.weekHigh52),
  },
  {
    key: 'weekLow52',
    label: '52W Low',
    align: 'right',
    sortable: true,
    cellClassName: 'num text-ink-muted',
    render: (row) => money(row.weekLow52),
  },
  {
    key: 'updatedAt',
    label: 'Updated',
    align: 'right',
    cellClassName: 'num text-xs text-ink-faint',
    render: (row) => shortTime(row.updatedAt),
  },
];

function MarketTable({
  rows,
  sort,
  setSort,
  emptyMessage = 'No market rows available.',
}) {
  const sorted = useMemo(
    () =>
      [...rows].sort((a, b) => {
        if (!sort.key) return 0;
        const av = a[sort.key];
        const bv = b[sort.key];
        if (av === bv) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        return (av > bv ? 1 : -1) * (sort.direction === 'asc' ? 1 : -1);
      }),
    [rows, sort.key, sort.direction],
  );
  const onSort = useCallback(
    (key) =>
      setSort((current) =>
        current.key === key
          ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
          : { key, direction: 'desc' },
      ),
    [setSort],
  );
  return (
    <DataTable
      columns={columns}
      rows={sorted}
      sort={sort}
      onSort={onSort}
      tableClassName="min-w-[960px]"
      getRowKey={(row) => row.token || row.tradingSymbol}
      emptyMessage={emptyMessage}
    />
  );
}

export default memo(MarketTable);
