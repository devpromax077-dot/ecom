"use client";

import { useState } from "react";
import { Price } from "@/components/store/price";
import { StockNote } from "@/components/store/stock-note";
import type { ProductVariant } from "@/server/queries/storefront-data";
import type { StockStatus } from "@/lib/storefront-rules";

/**
 * Price, variant choice and stock for one product. Cart and checkout arrive in M5, so the
 * add button is present but disabled.
 */
export function PurchasePanel({
  variants,
  price,
  compareAt,
  available,
  stock,
}: {
  variants: ProductVariant[];
  price: number;
  compareAt: number | null;
  available: number;
  stock: StockStatus;
}) {
  const firstInStock = variants.findIndex((variant) => variant.available > 0);
  const [selected, setSelected] = useState(firstInStock >= 0 ? firstInStock : 0);
  const chosen = variants[selected];

  const shownPrice = chosen ? chosen.price : price;
  const shownCompare = chosen ? chosen.compareAt : compareAt;
  const shownAvailable = chosen ? chosen.available : available;
  const shownStock = chosen ? chosen.stock : stock;

  return (
    <div className="space-y-6">
      <Price price={shownPrice} compareAt={shownCompare} showSaving className="text-2xl" />

      {variants.length > 0 ? (
        <fieldset>
          <legend className="text-ink mb-3 text-sm font-semibold">Choose an option</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant, index) => (
              <label
                key={variant.sku}
                className={`rounded-control has-[:focus-visible]:outline-primary flex min-h-11 cursor-pointer items-center border px-4 text-sm font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                  selected === index
                    ? "border-primary bg-petal text-ink"
                    : "border-line text-ink hover:border-primary"
                } ${variant.available <= 0 ? "opacity-60" : ""}`}
              >
                <input
                  type="radio"
                  name="variant"
                  value={variant.sku}
                  checked={selected === index}
                  onChange={() => setSelected(index)}
                  className="sr-only"
                />
                {variant.title}
                {variant.available <= 0 ? <span className="sr-only"> (out of stock)</span> : null}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <StockNote stock={shownStock} available={shownAvailable} />

      <div className="space-y-3">
        <button
          type="button"
          disabled
          className="bg-primary rounded-control h-14 w-full font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          Add to cart
        </button>
        <p className="text-muted text-sm">Cart and checkout are coming soon.</p>
      </div>
    </div>
  );
}
