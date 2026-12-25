import Link from "next/link";
import type { ProductCard as Card } from "@/server/queries/storefront-data";
import { ProductGrid } from "@/components/store/product-grid";

/** A titled block of products. Renders nothing when there are none, so empty sections collapse. */
export function ProductRail({
  id,
  eyebrow,
  title,
  href,
  products,
}: {
  id: string;
  eyebrow: string;
  title: string;
  href: string;
  products: Card[];
}) {
  if (products.length === 0) return null;
  return (
    <section
      aria-labelledby={id}
      className="mx-auto max-w-(--container-page) px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-primary text-sm font-semibold tracking-wider uppercase">{eyebrow}</p>
          <h2 id={id} className="text-h2 mt-2">
            {title}
          </h2>
        </div>
        <Link href={href} className="text-primary font-semibold underline underline-offset-4">
          View all
        </Link>
      </div>
      <div className="mt-10">
        <ProductGrid products={products} />
      </div>
    </section>
  );
}
