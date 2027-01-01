import { getCategories, getListing, searchListing } from "@/server/queries/storefront";
import { parseListingParams, type RawSearchParams, type SortValue } from "@/lib/storefront-rules";
import type { NavLink } from "@/content/site";
import { EmptyState } from "./empty-state";
import { inputClass } from "@/components/ui/field";
import { FilterDisclosure } from "./filter-disclosure";
import { ListingFilters } from "./listing-filters";
import { ListingFrame } from "./listing-frame";
import { getListingPromo, ListingPromo } from "./listing-promo";
import { Pagination } from "./pagination";
import { ProductGrid } from "./product-grid";
import { SortSelect } from "./sort-select";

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
  /** Shortcuts to narrower collections, shown at the top of the Filter panel. */
  rangeLinks?: NavLink[];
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

  const promo = props.scope.collectionSlug === "bundles" ? null : await getListingPromo();

  const searchBox = props.searchMode ? (
    <div className="mx-auto mb-8 flex max-w-xl gap-2.5 lg:col-span-2">
      <label htmlFor="q" className="sr-only">
        Search products
      </label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={params.q}
        placeholder="Name, SKU or keyword"
        className={`${inputClass} min-w-0 flex-1`}
      />
      <button
        type="submit"
        className="bg-rose hover:bg-rose-hover rounded-control px-5 font-semibold text-white transition-colors"
      >
        Search
      </button>
    </div>
  ) : null;

  return (
    <form
      action={props.basePath}
      method="get"
      className={
        promo
          ? "lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-7 xl:grid-cols-[18rem_minmax(0,1fr)]"
          : ""
      }
    >
      {searchBox}
      {promo ? <ListingPromo promo={promo} /> : null}

      <ListingFrame
        count={
          <p className="sr-only" aria-live="polite">
            {result.total} {result.total === 1 ? "product" : "products"}
          </p>
        }
        sort={<SortSelect value={params.sort} />}
        filters={
          <FilterDisclosure activeCount={activeCount}>
            <ListingFilters
              basePath={props.basePath}
              params={params}
              categories={categories}
              rangeLinks={props.rangeLinks ?? []}
              showCategories={props.showCategories ?? false}
              hasActiveFilters={hasActiveFilters}
            />
          </FilterDisclosure>
        }
      >
        <div>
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
      </ListingFrame>
    </form>
  );
}
