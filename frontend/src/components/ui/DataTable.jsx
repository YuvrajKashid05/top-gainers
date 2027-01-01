import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

const alignClass = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
};

const sortAlignClass = {
  left: 'justify-start',
  right: 'justify-end ml-auto',
  center: 'justify-center mx-auto',
};

/** @param {{columns: Array, rows: Array, getRowKey?: (row: object, index: number) => string|number, sort?: object, onSort?: (key: string) => void, emptyMessage?: string, tableClassName?: string}} props */
export default function DataTable({
  columns,
  rows,
  getRowKey = (_row, index) => index,
  sort,
  onSort,
  emptyMessage = 'No records available.',
  tableClassName = 'min-w-[820px]',
}) {
  return (
    <div className="table-shell">
      <div className="overflow-x-auto">
        <table className={`data-table ${tableClassName}`.trim()}>
          <thead>
            <tr>
              {columns.map((column) => {
                const align = column.align || 'left';
                return (
                  <th
                    key={column.key}
                    className={`${alignClass[align]} whitespace-nowrap ${column.headerClassName || ''}`.trim()}
                    aria-sort={
                      sort?.key === column.key
                        ? sort.direction === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                    }
                  >
                    {column.sortable && onSort ? (
                      <button
                        type="button"
                        className={`table-sort-button ${sortAlignClass[align]}`}
                        onClick={() => onSort(column.key)}
                      >
                        {align === 'right' && (
                          <SortIcon active={sort?.key === column.key} direction={sort?.direction} />
                        )}
                        <span>{column.label}</span>
                        {align !== 'right' && (
                          <SortIcon active={sort?.key === column.key} direction={sort?.direction} />
                        )}
                      </button>
                    ) : (
                      column.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={getRowKey(row, index)}>
                {columns.map((column) => {
                  const align = column.align || 'left';
                  return (
                    <td
                      key={column.key}
                      className={`${alignClass[align]} ${column.cellClassName || ''}`.trim()}
                    >
                      {column.render ? column.render(row, index) : row[column.key]}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <div className="empty-state">{emptyMessage}</div>}
    </div>
  );
}

function SortIcon({ active, direction }) {
  if (!active) return <ArrowUpDown size={12} className="opacity-45" aria-hidden="true" />;
  return direction === 'asc' ? (
    <ArrowUp size={12} className="text-accent" aria-hidden="true" />
  ) : (
    <ArrowDown size={12} className="text-accent" aria-hidden="true" />
  );
}
