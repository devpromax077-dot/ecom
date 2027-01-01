import { getCategories, getListing, searchListing } from "@/server/queries/storefront";
import {
  parseListingParams,
  SORT_OPTIONS,
  type RawSearchParams,
  type SortValue,
} from "@/lib/storefront-rules";
import { inputClass } from "@/components/ui/field";
import { EmptyState } from "./empty-state";
import { FilterDisclosure } from "./filter-disclosure";
import { ListingFilters } from "./listing-filters";
import { Pagination } from "./pagination";
import { ProductGrid } from "./product-grid";

export type ListingScope = {
  collectionSlug?: string | null;
  categorySlug?: string;
  bestsellers?: boolean;
  topSelling?: boolean;
  featured?: boolean;
};

export type ListingViewProps = {
  basePath: string;
  scope: ListingScope;
  defaultSort: SortValue;
  searchParams: Promise<RawSearchParams>;
  showCategories?: boolean;
  searchMode?: boolean;
  emptyTitle: string;
  emptyHint?: string;
};

/**
 * A product grid driven by the URL: filters, sort and page all come from the query string,
 * so every view can be linked, shared and bookmarked. Reads the search params itself, so
 * callers must wrap it in Suspense.
 */
export async function ListingView(props: ListingViewProps) {
  const raw = await props.searchParams;
  const params = parseListingParams(raw, props.defaultSort);
  const categories = props.showCategories ? await getCategories() : [];

  const filters = {
    sort: params.sort,
    page: params.page,
    step: params.step,
    band: params.band,
    inStock: params.inStock,
  };
  const result = props.searchMode
    ? await searchListing({ ...filters, search: params.q })
    : await getListing({
        ...filters,
        ...props.scope,
        categorySlug: props.showCategories ? params.category : (props.scope.categorySlug ?? null),
      });

  const activeCount = [params.step, params.band, params.inStock, params.category].filter(
    Boolean,
  ).length;
  const hasActiveFilters = activeCount > 0 || params.q.length > 0;

  return (
    <form
      action={props.basePath}
      method="get"
      className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-12"
    >
      <FilterDisclosure activeCount={activeCount}>
        <ListingFilters
          basePath={props.basePath}
          params={params}
          categories={categories}
          showCategories={props.showCategories ?? false}
          searchMode={props.searchMode ?? false}
          hasActiveFilters={hasActiveFilters}
        />
      </FilterDisclosure>

      <div className="min-w-0">
        <div className="border-divider flex flex-wrap items-center justify-between gap-4 border-b pb-4">
          <p className="text-muted text-sm" aria-live="polite">
            {result.total} {result.total === 1 ? "product" : "products"}
          </p>
          <div className="flex items-center gap-2">
            <label htmlFor="sort" className="text-muted text-sm whitespace-nowrap">
              Sort by
            </label>
            <select
              id="sort"
              name="sort"
              defaultValue={params.sort}
              className={`${inputClass} mt-0! h-11 w-auto min-w-0`}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="border-ink text-ink hover:bg-petal rounded-control h-11 border bg-white px-4 text-sm font-semibold"
            >
              Sort
            </button>
          </div>
        </div>

        <div className="mt-8">
          {result.items.length > 0 ? (
            <>
              <h2 className="sr-only">Products</h2>
              <ProductGrid products={result.items} columns={3} />
            </>
          ) : (
            <EmptyState title={props.emptyTitle}>
              {props.emptyHint ? <p>{props.emptyHint}</p> : null}
              {hasActiveFilters ? (
                <p className="mt-3">
                  <a
                    href={props.basePath}
                    className="text-primary font-semibold underline underline-offset-4"
                  >
                    Clear all filters
                  </a>
                </p>
              ) : null}
            </EmptyState>
          )}
        </div>

        <Pagination
          basePath={props.basePath}
          params={params}
          defaultSort={props.defaultSort}
          page={result.page}
          pageCount={result.pageCount}
        />
      </div>
    </form>
  );
}
