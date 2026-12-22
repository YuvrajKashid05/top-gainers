import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import Button from '@/components/ui/Button.jsx';
import Card from '@/components/ui/Card.jsx';
import Field from '@/components/ui/Field.jsx';

const EMPTY_DRAFT = { date: '', symbol: '', rank: '', topN: '' };

export default function HistoryFilters({ filters, apply, reset }) {
  const [draft, setDraft] = useState({
    date: filters.date,
    symbol: filters.symbol,
    rank: filters.rank,
    topN: filters.topN,
  });

  useEffect(() => {
    setDraft({
      date: filters.date,
      symbol: filters.symbol,
      rank: filters.rank,
      topN: filters.topN,
    });
  }, [filters.date, filters.symbol, filters.rank, filters.topN]);

  const set = (key, value) => setDraft((current) => ({ ...current, [key]: value }));

  const onSubmit = (event) => {
    event.preventDefault();
    apply(draft);
  };

  const onReset = () => {
    setDraft(EMPTY_DRAFT);
    reset();
  };

  return (
    <Card>
      <form
        onSubmit={onSubmit}
        className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_0.65fr_0.65fr_auto]"
      >
        <Field label="Date" htmlFor="history-date">
          <input
            id="history-date"
            type="date"
            value={draft.date}
            onChange={(e) => set('date', e.target.value)}
            className="input num"
          />
        </Field>
        <Field label="Symbol" htmlFor="history-symbol">
          <input
            id="history-symbol"
            placeholder="e.g. SBIN"
            value={draft.symbol}
            onChange={(e) => set('symbol', e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Rank" htmlFor="history-rank">
          <input
            id="history-rank"
            type="number"
            min="1"
            max="100"
            value={draft.rank}
            onChange={(e) => set('rank', e.target.value)}
            className="input num"
          />
        </Field>
        <Field label="Top N" htmlFor="history-topn">
          <input
            id="history-topn"
            type="number"
            min="5"
            max="100"
            value={draft.topN}
            onChange={(e) => set('topN', e.target.value)}
            className="input num"
          />
        </Field>
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
          <Button type="submit" variant="primary" className="flex-1 lg:flex-none">
            <Search size={14} aria-hidden="true" /> Apply
          </Button>
          <Button type="button" onClick={onReset}>
            Clear
          </Button>
        </div>
      </form>
    </Card>
  );
}
