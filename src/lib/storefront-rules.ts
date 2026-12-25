import { ROUTINE_STEPS, type RoutineStep } from "@/lib/catalog-rules";

/** Pure storefront rules: URL parsing, sorting options, price bands and stock wording. */

export const PAGE_SIZE = 12;
export const LOW_STOCK_THRESHOLD = 5;
const MAX_PAGE = 500;

export const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "best-selling", label: "Best selling" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;
export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

export const PRICE_BANDS = [
  { value: "under-1000", label: "Under Rs 1,000", min: null, max: 999 },
  { value: "1000-1999", label: "Rs 1,000 to Rs 1,999", min: 1000, max: 1999 },
  { value: "2000-plus", label: "Rs 2,000 and above", min: 2000, max: null },
] as const;
export type PriceBand = (typeof PRICE_BANDS)[number]["value"];

export type ListingParams = {
  sort: SortValue;
  page: number;
  step: RoutineStep | null;
  band: PriceBand | null;
  inStock: boolean;
  category: string | null;
  q: string;
};

export type RawSearchParams = Record<string, string | string[] | undefined>;

function first(raw: RawSearchParams, key: string): string {
  const value = raw[key];
  const picked = Array.isArray(value) ? value[0] : value;
  return typeof picked === "string" ? picked.trim() : "";
}

/** Reads listing filters from the URL. Anything unrecognised falls back to the default. */
export function parseListingParams(raw: RawSearchParams, defaultSort: SortValue): ListingParams {
  const sortValue = first(raw, "sort");
  const sort = SORT_OPTIONS.some((option) => option.value === sortValue)
    ? (sortValue as SortValue)
    : defaultSort;

  const pageNumber = Number.parseInt(first(raw, "page"), 10);
  const page = Number.isInteger(pageNumber) && pageNumber >= 1 ? Math.min(pageNumber, MAX_PAGE) : 1;

  const stepValue = first(raw, "step");
  const step = (ROUTINE_STEPS as readonly string[]).includes(stepValue)
    ? (stepValue as RoutineStep)
    : null;

  const bandValue = first(raw, "price");
  const band = PRICE_BANDS.find((option) => option.value === bandValue)?.value ?? null;

  const categoryValue = first(raw, "category");
  const category = /^[a-z0-9-]{1,80}$/.test(categoryValue) ? categoryValue : null;

  return {
    sort,
    page,
    step,
    band,
    inStock: first(raw, "stock") === "1",
    category,
    q: first(raw, "q").slice(0, 80),
  };
}

export function priceBounds(band: PriceBand | null): { min: number | null; max: number | null } {
  const found = PRICE_BANDS.find((option) => option.value === band);
  return found ? { min: found.min, max: found.max } : { min: null, max: null };
}

export type StockStatus = "in" | "low" | "out";

export function stockStatus(available: number): StockStatus {
  if (available <= 0) return "out";
  if (available <= LOW_STOCK_THRESHOLD) return "low";
  return "in";
}

/** Whole-percent saving against the struck-through price. Zero when there is no saving. */
export function discountPercent(price: number, compareAt: number | null): number {
  if (compareAt === null || compareAt <= 0 || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

/**
 * Link to a listing with the given filters. Defaults are left out so URLs stay short,
 * and page 1 is never written.
 */
export function listingHref(
  basePath: string,
  params: ListingParams,
  defaultSort: SortValue,
  overrides: Partial<ListingParams> = {},
): string {
  const merged = { ...params, ...overrides };
  const search = new URLSearchParams();
  if (merged.q) search.set("q", merged.q);
  if (merged.category) search.set("category", merged.category);
  if (merged.step) search.set("step", merged.step);
  if (merged.band) search.set("price", merged.band);
  if (merged.inStock) search.set("stock", "1");
  if (merged.sort !== defaultSort) search.set("sort", merged.sort);
  if (merged.page > 1) search.set("page", String(merged.page));
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}
