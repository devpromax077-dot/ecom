import Link from "next/link";
import { discountPercent } from "@/lib/storefront-rules";
import type { ProductCard as Card } from "@/server/queries/storefront-data";
import { CardBuyButton } from "./card-buy-button";
import { Price } from "./price";
import { StockNote } from "./stock-note";
import { StoreImage } from "./store-image";

const CARD_SIZES = "(min-width: 1024px) 33vw, (min-width: 300px) 50vw, 100vw";

export function ProductCard({ product, priority = false }: { product: Card; priority?: boolean }) {
  const saving = discountPercent(product.price, product.compareAt);
  const badge = saving > 0 ? `Save ${saving}%` : product.bestseller ? "Best seller" : null;
  return (
    <li className="rounded-card flex min-w-0 flex-col overflow-hidden bg-[#f4f4f4]">
      <Link href={`/products/${product.slug}`} className="group block flex-1">
        <div className="relative aspect-square overflow-hidden">
          {product.image ? (
            <StoreImage src={product.image} alt="" sizes={CARD_SIZES} priority={priority} />
          ) : null}
          {product.stock === "out" ? (
            <span className="text-ink rounded-control absolute top-3 left-3 bg-white px-2.5 py-1 text-xs font-semibold">
              Sold out
            </span>
          ) : badge ? (
            <span
              className={`rounded-control absolute top-[8%] left-1/2 -translate-x-1/2 px-2 py-0.5 text-[0.6875rem] font-bold tracking-wide whitespace-nowrap uppercase sm:px-3 sm:py-1 sm:text-sm ${
                saving > 0 ? "bg-primary text-white" : "bg-accent text-ink"
              }`}
            >
              {badge}
            </span>
          ) : null}
        </div>
        <div className="flex flex-col items-center gap-1.5 px-2 pt-3 pb-4 text-center sm:gap-2 sm:px-3 sm:pt-4 sm:pb-6">
          <h3 className="text-ink group-hover:text-primary text-[0.9375rem] leading-snug [overflow-wrap:anywhere] transition-colors sm:text-lg sm:tracking-[0.03em] xl:text-xl">
            {product.name}
          </h3>
          <Price
            price={product.price}
            compareAt={product.compareAt}
            fromPrice={product.fromPrice}
            className="justify-center sm:text-lg"
          />
          {product.stock === "in" ? null : (
            <StockNote stock={product.stock} available={product.available} />
          )}
        </div>
      </Link>
      <CardBuyButton
        productId={product.id}
        slug={product.slug}
        name={product.name}
        hasOptions={product.fromPrice}
        soldOut={product.stock === "out"}
      />
    </li>
  );
}
