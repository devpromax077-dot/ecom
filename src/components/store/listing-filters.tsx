import Link from "next/link";
import { routineSteps, type NavLink } from "@/content/site";
import { inputClass } from "@/components/ui/field";
import { PRICE_BANDS, type ListingParams } from "@/lib/storefront-rules";

const labelClass = "text-ink mb-2 block text-sm font-semibold";
const selectClass = `${inputClass} w-full`;

/** Filter controls. They are plain form fields, so they work without JavaScript. */
export function ListingFilters({
  basePath,
  params,
  categories,
  rangeLinks,
  showCategories,
  hasActiveFilters,
}: {
  basePath: string;
  params: ListingParams;
  categories: { slug: string; name: string }[];
  rangeLinks: NavLink[];
  showCategories: boolean;
  hasActiveFilters: boolean;
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {rangeLinks.length > 0 ? (
        <nav aria-label="Product types" className="sm:col-span-2">
          <p className={labelClass}>Product type</p>
          <ul className="flex flex-wrap gap-2">
            {rangeLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="border-line text-ink hover:border-primary hover:text-primary inline-flex min-h-11 items-center rounded-full border bg-white px-4 text-sm font-semibold transition-colors"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {showCategories ? (
        <div>
          <label htmlFor="category" className={labelClass}>
            Category
          </label>
          <select
            id="category"
            name="category"
            defaultValue={params.category ?? ""}
            className={selectClass}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.slug} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div>
        <label htmlFor="step" className={labelClass}>
          Routine step
        </label>
        <select id="step" name="step" defaultValue={params.step ?? ""} className={selectClass}>
          <option value="">Any step</option>
          {routineSteps.map((step) => (
            <option key={step.key} value={step.key}>
              {step.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="price" className={labelClass}>
          Price
        </label>
        <select id="price" name="price" defaultValue={params.band ?? ""} className={selectClass}>
          <option value="">Any price</option>
          {PRICE_BANDS.map((band) => (
            <option key={band.value} value={band.value}>
              {band.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-3 self-end sm:min-h-11">
        <input
          id="stock"
          name="stock"
          type="checkbox"
          value="1"
          defaultChecked={params.inStock}
          className="accent-primary h-5 w-5"
        />
        <label htmlFor="stock" className="text-ink text-sm font-semibold">
          In stock only
        </label>
      </div>

      <div className="flex flex-col gap-3 sm:col-span-2">
        <button
          type="submit"
          className="bg-rose hover:bg-rose-hover rounded-control h-12 font-semibold text-white transition-colors"
        >
          Show results
        </button>
        {hasActiveFilters ? (
          <Link
            href={basePath}
            className="text-primary text-center text-sm font-semibold underline underline-offset-4"
          >
            Clear all filters
          </Link>
        ) : null}
      </div>
    </div>
  );
}
