import Link from "next/link";
import { routineSteps } from "@/content/site";
import type { ProductCard as Card } from "@/server/queries/storefront-data";
import { Price } from "./price";
import { StockNote } from "./stock-note";
import { StoreImage } from "./store-image";

const CARD_SIZES = "(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, 50vw";

export function ProductCard({ product, priority = false }: { product: Card; priority?: boolean }) {
  const step = routineSteps.find((item) => item.key === product.routineStep);
  return (
    <li className="group min-w-0">
      <Link href={`/products/${product.slug}`} className="block">
        <div className="rounded-card bg-petal relative aspect-[4/5] overflow-hidden">
          {product.image ? (
            <StoreImage src={product.image} alt="" sizes={CARD_SIZES} priority={priority} />
          ) : null}
          {product.stock === "out" ? (
            <span className="text-ink rounded-control absolute top-3 left-3 bg-white px-2.5 py-1 text-xs font-semibold">
              Sold out
            </span>
          ) : null}
        </div>
        <div className="mt-4 space-y-1.5">
          {step ? (
            <p className="text-primary text-xs font-semibold tracking-wider uppercase">
              {step.label}
            </p>
          ) : null}
          <h3 className="text-ink group-hover:text-primary line-clamp-2 text-base font-semibold transition-colors">
            {product.name}
          </h3>
          <Price
            price={product.price}
            compareAt={product.compareAt}
            fromPrice={product.fromPrice}
          />
          <StockNote stock={product.stock} available={product.available} />
        </div>
      </Link>
    </li>
  );
}
