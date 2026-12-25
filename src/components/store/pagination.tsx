import Link from "next/link";
import type { ListingParams } from "@/lib/storefront-rules";
import { listingHref, type SortValue } from "@/lib/storefront-rules";

export function Pagination({
  basePath,
  params,
  defaultSort,
  page,
  pageCount,
}: {
  basePath: string;
  params: ListingParams;
  defaultSort: SortValue;
  page: number;
  pageCount: number;
}) {
  if (pageCount <= 1) return null;
  const linkClass =
    "rounded-control border-divider text-ink hover:border-primary inline-flex h-11 items-center border bg-white px-4 text-sm font-semibold";
  return (
    <nav aria-label="Pagination" className="mt-12 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link
          href={listingHref(basePath, params, defaultSort, { page: page - 1 })}
          rel="prev"
          className={linkClass}
        >
          Previous
        </Link>
      ) : (
        <span aria-hidden="true" className="h-11" />
      )}
      <p className="text-muted text-sm">
        Page {page} of {pageCount}
      </p>
      {page < pageCount ? (
        <Link
          href={listingHref(basePath, params, defaultSort, { page: page + 1 })}
          rel="next"
          className={linkClass}
        >
          Next
        </Link>
      ) : (
        <span aria-hidden="true" className="h-11" />
      )}
    </nav>
  );
}
