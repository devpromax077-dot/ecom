import type { ProductCard as Card } from "@/server/queries/storefront-data";
import { Container } from "@/components/ui/container";
import { SectionHeader } from "./section-header";
import { ProductGrid } from "@/components/store/product-grid";

/** A titled block of products. Renders nothing when there are none, so empty sections collapse. */
export function ProductRail({
  id,
  title,
  href,
  products,
}: {
  id: string;
  title: string;
  href: string;
  products: Card[];
}) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby={id}>
      <Container className="py-10 lg:py-14">
        <SectionHeader id={id} title={title} href={href} linkLabel="View all" />
        <div className="mt-7 lg:mt-9">
          <ProductGrid products={products} columns={3} />
        </div>
      </Container>
    </section>
  );
}
