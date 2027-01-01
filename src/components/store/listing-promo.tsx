import Link from "next/link";
import { getCollections } from "@/server/queries/storefront";
import { StoreImage } from "./store-image";

/** Banner beside the grid on wide screens. Shows the live bundles collection, or nothing. */
export async function getListingPromo() {
  const ranges = await getCollections(["range", "merch"]);
  return ranges.find((range) => range.slug === "bundles" && range.productCount > 0) ?? null;
}

type Promo = NonNullable<Awaited<ReturnType<typeof getListingPromo>>>;

export function ListingPromo({ promo }: { promo: Promo }) {
  return (
    <aside aria-label="Bundles" className="hidden lg:block">
      <Link
        href={`/collections/${promo.slug}`}
        className="group rounded-card bg-petal sticky top-28 block overflow-hidden shadow-sm transition-shadow duration-300 hover:shadow-md"
      >
        {promo.image ? (
          <span className="relative block aspect-4/5 overflow-hidden">
            <span className="absolute inset-0 transition-transform duration-500 group-hover:scale-105">
              <StoreImage src={promo.image} alt="" sizes="20rem" />
            </span>
          </span>
        ) : null}
        <span className="bg-primary block p-5">
          <span className="font-display block text-xl leading-tight font-semibold text-white xl:text-2xl">
            A full routine in one set
          </span>
          <span className="rounded-control text-primary mt-4 inline-flex min-h-11 items-center gap-2 bg-white px-5 font-semibold">
            Shop bundles
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="size-5 transition-transform duration-300 group-hover:translate-x-1"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 10h12M11.5 5.5 16 10l-4.5 4.5" />
            </svg>
          </span>
        </span>
      </Link>
    </aside>
  );
}
