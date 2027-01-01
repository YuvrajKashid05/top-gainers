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
      className="flex flex-nowrap items-center justify-between gap-1.5 border-t border-line pt-4 sm:gap-3"
    >
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <Button
          disabled={page <= 1}
          onClick={() => update('page', 1)}
          ariaLabel="First page"
          className="h-8 w-8 p-0 sm:h-9 sm:w-9"
        >
          <ChevronsLeft size={15} aria-hidden="true" />
        </Button>
        <Button
          disabled={page <= 1}
          onClick={() => update('page', page - 1)}
          ariaLabel="Previous page"
          className="h-8 w-8 px-0 text-xs sm:h-9 sm:w-auto sm:px-3"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          <span className="hidden sm:inline">Previous</span>
        </Button>
      </div>
      <form
        onSubmit={handleSubmit}
        className="flex min-w-0 items-center gap-1.5 text-xs text-ink-muted sm:gap-2"
        aria-label="Go to page"
      >
        <label htmlFor="history-page-input" className="hidden sm:inline">
          Page
        </label>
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
          className="input num h-8 w-11 shrink-0 px-1.5 text-center text-xs sm:h-9 sm:w-16 sm:px-2"
        />
        <span className="num shrink-0">
          <span className="sm:hidden">/ </span>
          <span className="hidden sm:inline">of </span>
          {maxPage.toLocaleString('en-IN')}
        </span>
        <Button
          type="submit"
          disabled={maxPage <= 1}
          className="h-8 shrink-0 px-2 text-xs sm:h-9 sm:px-2.5"
        >
          Go
        </Button>
      </form>
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <Button
          disabled={page >= maxPage}
          onClick={() => update('page', page + 1)}
          ariaLabel="Next page"
          className="h-8 w-8 px-0 text-xs sm:h-9 sm:w-auto sm:px-3"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight size={14} aria-hidden="true" />
        </Button>
        <Button
          disabled={page >= maxPage}
          onClick={() => update('page', maxPage)}
          ariaLabel="Last page"
          className="h-8 w-8 p-0 sm:h-9 sm:w-9"
        >
          <ChevronsRight size={15} aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
