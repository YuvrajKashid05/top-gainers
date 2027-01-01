import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import Button from '@/components/ui/Button.jsx';

export default function Pagination({ page, totalPages, update }) {
  const maxPage = Math.max(1, totalPages);
  const [draft, setDraft] = useState(String(page));

  useEffect(() => {
    setDraft(String(page));
  }, [page]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const parsed = Number.parseInt(draft, 10);
    if (!Number.isFinite(parsed)) {
      setDraft(String(page));
      return;
    }
    const target = Math.min(Math.max(1, parsed), maxPage);
    setDraft(String(target));
    if (target !== page) {
      update('page', target);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setDraft(String(page));
      event.currentTarget.blur();
    }
  };

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"
    >
      <div className="flex items-center gap-1.5">
        <Button
          disabled={page <= 1}
          onClick={() => update('page', 1)}
          ariaLabel="First page"
          className="h-9 w-9 p-0"
        >
          <ChevronsLeft size={15} aria-hidden="true" />
        </Button>
        <Button
          disabled={page <= 1}
          onClick={() => update('page', page - 1)}
          className="h-9 px-3 text-xs"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          <span>Previous</span>
        </Button>
      </div>
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 text-xs text-ink-muted"
        aria-label="Go to page"
      >
        <label htmlFor="history-page-input">Page</label>
        <input
          id="history-page-input"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label="Page number"
          disabled={maxPage <= 1}
          value={draft}
          onChange={(event) => setDraft(event.target.value.replace(/\D/g, ''))}
          onFocus={(event) => event.target.select()}
          onKeyDown={handleKeyDown}
          className="input num h-9 w-16 px-2 text-center text-xs"
        />
        <span className="num">of {maxPage.toLocaleString('en-IN')}</span>
        <Button type="submit" disabled={maxPage <= 1} className="h-9 px-2.5 text-xs">
          Go
        </Button>
      </form>
      <div className="flex items-center gap-1.5">
        <Button
          disabled={page >= maxPage}
          onClick={() => update('page', page + 1)}
          className="h-9 px-3 text-xs"
        >
          <span>Next</span>
          <ChevronRight size={14} aria-hidden="true" />
        </Button>
        <Button
          disabled={page >= maxPage}
          onClick={() => update('page', maxPage)}
          ariaLabel="Last page"
          className="h-9 w-9 p-0"
        >
          <ChevronsRight size={15} aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
