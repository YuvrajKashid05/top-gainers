import Card from '@/components/ui/Card.jsx';
import { dateTime, money, percent } from '@/utils/format.js';

export default function CaptureList({ rows }) {
  return (
    <Card className="p-5">
      <h2 className="mb-3 text-sm font-semibold text-ink">Capture timestamps</h2>
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {rows
          .slice()
          .reverse()
          .map((row) => (
            <div key={row.id} className="metric-card">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="num font-medium text-ink">Rank #{row.rank}</span>
                <span
                  className={`num font-semibold ${
                    row.changePercent >= 0 ? 'text-gain' : 'text-loss'
                  }`}
                >
                  {percent(row.changePercent)}
                </span>
              </div>
              <div className="num mt-1 flex items-center justify-between gap-2 text-xs text-ink-faint">
                <span>{dateTime(row.capturedAt)}</span>
                <span className="text-ink-muted">{money(row.ltp)}</span>
              </div>
            </div>
          ))}
      </div>
    </Card>
  );
}
