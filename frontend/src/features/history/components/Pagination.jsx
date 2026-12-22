import Button from '@/components/ui/Button.jsx';

export default function Pagination({ page, totalPages, update }) {
  return (
    <div className="flex items-center justify-between border-t border-line pt-4">
      <Button
        disabled={page <= 1}
        onClick={() => update('page', page - 1)}
        className="h-9 px-3 text-xs"
      >
        Previous
      </Button>
      <span className="num text-xs text-ink-muted">
        Page {page} of {totalPages}
      </span>
      <Button
        disabled={page >= totalPages}
        onClick={() => update('page', page + 1)}
        className="h-9 px-3 text-xs"
      >
        Next
      </Button>
    </div>
  );
}
