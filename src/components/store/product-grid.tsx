import type { ProductCard as Card } from "@/server/queries/storefront-data";
import { ProductCard } from "./product-card";

export function ProductGrid({ products, columns = 4 }: { products: Card[]; columns?: 3 | 4 }) {
  return (
    <ul
      className={`grid grid-cols-1 gap-x-3 gap-y-6 min-[300px]:grid-cols-2 sm:gap-x-4 sm:gap-y-10 lg:grid-cols-3 lg:gap-x-8 ${columns === 4 ? "xl:grid-cols-4" : ""}`}
    >
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} priority={index < 2} />
      ))}
    </ul>
  );
}
