import { Clock3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import Card from '@/components/ui/Card.jsx';
import { MARKET_WINDOW } from '@/config/constants.js';

export default function MarketClosedState() {
  return (
    <Card className="px-6 py-14 text-center">
      <div className="mx-auto flex max-w-md flex-col items-center">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-subtle text-ink-muted">
          <Clock3 size={20} aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold tracking-tight text-ink">Market is closed</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          NSE snapshots run Monday through Friday,{' '}
          <span className="num text-ink">
            {MARKET_WINDOW.open}–{MARKET_WINDOW.close}
          </span>{' '}
          IST.
        </p>
        <p className="mt-1.5 text-xs text-ink-faint">
          No live quotes are fetched outside market hours.
        </p>
        <Link to="/history" className="button button-secondary mt-5">
          View snapshot history
        </Link>
      </div>
    </Card>
  );
}
