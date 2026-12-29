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
  const desktop = columns === 4 ? "lg:grid-cols-4" : "md:grid-cols-3";
  return (
    <ul className={`grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-6 ${desktop}`}>
      {collections.map((collection) => (
        <li key={collection.slug}>
          <Link
            href={`/collections/${collection.slug}`}
            className="group rounded-card bg-petal relative block aspect-[4/3] overflow-hidden"
          >
            {collection.image ? (
              <StoreImage
                src={collection.image}
                alt=""
                sizes="(min-width: 1024px) 33vw, (min-width: 768px) 33vw, 50vw"
              />
            ) : null}
            <div className="from-ink/70 absolute inset-x-0 bottom-0 bg-linear-to-t to-transparent p-4 pt-12">
              <p className="font-display text-lg text-white">{collection.name}</p>
              <p className="text-xs text-white/85">
                {collection.productCount} {collection.productCount === 1 ? "product" : "products"}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
