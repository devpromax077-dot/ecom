import Link from "next/link";
import type { CollectionSummary } from "@/server/queries/storefront-data";
import { StoreImage } from "@/components/store/store-image";

export function CollectionTiles({
  collections,
  columns = 3,
}: {
  collections: CollectionSummary[];
  columns?: 3 | 4;
}) {
  return (
    <ul
      className={`grid grid-cols-2 gap-3 sm:gap-5 lg:gap-7 ${columns === 4 ? "lg:grid-cols-4" : "md:grid-cols-3"}`}
    >
      {collections.map((collection) => (
        <li key={collection.slug}>
          <Link
            href={`/collections/${collection.slug}`}
            className="group rounded-card flex h-full flex-col overflow-hidden bg-white shadow-sm transition-shadow duration-300 hover:shadow-md"
          >
            <span className="bg-petal relative block aspect-4/5 overflow-hidden">
              {collection.image ? (
                <span className="absolute inset-0 transition-transform duration-500 group-hover:scale-105">
                  <StoreImage
                    src={collection.image}
                    alt=""
                    sizes="(min-width: 1024px) 33vw, (min-width: 768px) 33vw, 50vw"
                  />
                </span>
              ) : null}
            </span>
            <span className="flex flex-1 items-center justify-between gap-3 px-4 py-4 sm:px-5">
              <span>
                <span className="font-display text-ink group-hover:text-primary block text-base leading-snug font-semibold transition-colors sm:text-lg">
                  {collection.name}
                </span>
                <span className="text-muted block text-sm">
                  {collection.productCount} {collection.productCount === 1 ? "product" : "products"}
                </span>
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="text-primary hidden size-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1 sm:block"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 10h12M11.5 5.5 16 10l-4.5 4.5" />
              </svg>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
