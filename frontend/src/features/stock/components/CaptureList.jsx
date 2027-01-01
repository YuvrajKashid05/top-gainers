import Card from '@/components/ui/Card.jsx';
import { dateTime, money, percent } from '@/utils/format.js';

export default function CaptureList({ rows }) {
  const ordered = rows.slice().reverse();
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
        <h2 className="text-sm font-semibold text-ink">Capture log</h2>
        <span className="num text-xs text-ink-faint">{ordered.length} snapshots</span>
      </div>
      <div className="overflow-x-auto">
        <table className="data-table min-w-[460px]">
          <thead>
            <tr>
              <th className="text-left">Captured</th>
              <th className="text-right">Rank</th>
              <th className="text-right">LTP</th>
              <th className="text-right">Chg %</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((row) => (
              <tr key={row.id}>
                <td className="num text-[13px] text-ink-muted">{dateTime(row.capturedAt)}</td>
                <td className="num text-right text-[13px] text-ink-faint">#{row.rank}</td>
                <td className="num text-right font-medium text-ink">{money(row.ltp)}</td>
                <td className="num text-right">
                  <span
                    className={`change-pill ${
                      row.changePercent >= 0 ? 'change-pill-gain' : 'change-pill-loss'
                    }`}
                  >
                    {percent(row.changePercent)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
