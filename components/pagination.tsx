import Link from "next/link";

type PaginationProps = {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  itemLabel: string;
  hrefForPage: (page: number) => string;
  label: string;
};

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  itemLabel,
  hrefForPage,
  label,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const safePage = Math.min(Math.max(page, 1), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, total);

  return (
    <nav
      className="mt-12 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between"
      aria-label={label}
    >
      <p className="text-sm text-slate-muted">
        {start}–{end} of {total} {itemLabel}
        {total === 1 ? "" : "s"}
      </p>
      <div className="flex flex-wrap gap-2">
        {safePage > 1 ? (
          <Link
            href={hrefForPage(safePage - 1)}
            rel="prev"
            className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-midnight transition-all duration-150 hover:border-midnight/30 hover:bg-mist focus-ring"
          >
            &larr; Previous
          </Link>
        ) : null}
        <span className="inline-flex min-h-10 items-center rounded-full bg-midnight px-4 py-2 text-sm font-medium text-white">
          Page {safePage} of {totalPages}
        </span>
        {safePage < totalPages ? (
          <Link
            href={hrefForPage(safePage + 1)}
            rel="next"
            className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-midnight transition-all duration-150 hover:border-midnight/30 hover:bg-mist focus-ring"
          >
            Next &rarr;
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
