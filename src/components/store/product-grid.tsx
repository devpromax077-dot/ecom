import type { ProductCard as Card } from "@/server/queries/storefront-data";
import { ProductCard } from "./product-card";

export function ProductGrid({ products, columns = 4 }: { products: Card[]; columns?: 3 | 4 }) {
  return (
    <ul
      className={`grid grid-cols-1 gap-3 in-data-[view=list]:grid-cols-1! min-[300px]:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-7 in-data-[view=dense]:lg:grid-cols-4 in-data-[view=dense]:lg:gap-4 ${columns === 4 ? "xl:grid-cols-4" : ""}`}
    >
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} priority={index < 2} />
      ))}
    </ul>
  );
}
