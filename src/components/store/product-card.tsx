import Link from "next/link";
import { discountPercent } from "@/lib/storefront-rules";
import type { ProductCard as Card } from "@/server/queries/storefront-data";
import { CardBuyButton } from "./card-buy-button";
import { Price } from "./price";
import { StockNote } from "./stock-note";
import { StoreImage } from "./store-image";

const CARD_SIZES = "(min-width: 1024px) 33vw, (min-width: 300px) 50vw, 100vw";

const badgeClass =
  "absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap sm:top-4 sm:left-4 sm:px-3 sm:text-sm";

export function ProductCard({ product, priority = false }: { product: Card; priority?: boolean }) {
  const saving = discountPercent(product.price, product.compareAt);
  const badge = saving > 0 ? `Save ${saving}%` : product.bestseller ? "Best seller" : null;
  return (
    <li className="rounded-card group flex min-w-0 flex-col overflow-hidden bg-white shadow-sm transition-shadow duration-300 hover:shadow-md in-data-[view=list]:sm:flex-row in-data-[view=list]:sm:items-center">
      <Link
        href={`/products/${product.slug}`}
        className="block flex-1 in-data-[view=list]:flex in-data-[view=list]:w-full in-data-[view=list]:items-center"
      >
        <div className="bg-petal relative aspect-4/5 overflow-hidden in-data-[view=list]:w-28 in-data-[view=list]:shrink-0 in-data-[view=list]:sm:w-44">
          {product.image ? (
            <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-105">
              <StoreImage src={product.image} alt="" sizes={CARD_SIZES} priority={priority} />
            </div>
          ) : null}
          {product.stock === "out" ? (
            <span className={`${badgeClass} text-ink bg-white`}>Sold out</span>
          ) : badge ? (
            <span
              className={`${badgeClass} ${saving > 0 ? "bg-primary text-white" : "bg-accent text-ink"}`}
            >
              {badge}
            </span>
          ) : null}
        </div>
        <div className="flex flex-col items-center gap-1 px-3 pt-4 pb-4 text-center in-data-[view=list]:flex-1 in-data-[view=list]:items-start in-data-[view=list]:text-left sm:px-5 sm:pt-5">
          <h3 className="text-ink group-hover:text-primary text-[0.9375rem] leading-snug font-semibold [overflow-wrap:anywhere] transition-colors sm:text-lg xl:text-xl">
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
