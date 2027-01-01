"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/components/cart/cart-provider";
import { Price } from "@/components/store/price";
import { StockNote } from "@/components/store/stock-note";
import { MAX_QUANTITY } from "@/lib/cart-rules";
import type { StockStatus } from "@/lib/storefront-rules";
import type { ProductVariant } from "@/server/queries/storefront-data";

/** Price, option, quantity and add-to-cart for one product. */
export function PurchasePanel({
  productId,
  variants,
  price,
  compareAt,
  available,
  stock,
}: {
  productId: string;
  variants: ProductVariant[];
  price: number;
  compareAt: number | null;
  available: number;
  stock: StockStatus;
}) {
  const { add } = useCart();
  const router = useRouter();
  const firstInStock = variants.findIndex((variant) => variant.available > 0);
  const [selected, setSelected] = useState(firstInStock >= 0 ? firstInStock : 0);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const chosen = variants[selected];

  const shownPrice = chosen ? chosen.price : price;
  const shownCompare = chosen ? chosen.compareAt : compareAt;
  const shownAvailable = chosen ? chosen.available : available;
  const shownStock = chosen ? chosen.stock : stock;

  const maxQuantity = Math.min(MAX_QUANTITY, Math.max(shownAvailable, 0));
  const canBuy = maxQuantity > 0;
  const shownQuantity = Math.min(quantity, Math.max(maxQuantity, 1));

  function choose(index: number) {
    setSelected(index);
    setAdded(false);
  }

  function onAdd() {
    add({ productId, variantSku: chosen ? chosen.sku : null, quantity: shownQuantity });
    setAdded(true);
  }

  function onBuy() {
    add({ productId, variantSku: chosen ? chosen.sku : null, quantity: shownQuantity });
    router.push("/checkout");
  }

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
                  onChange={() => choose(index)}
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

      {canBuy ? (
        <div className="flex items-center gap-4">
          <span className="text-ink text-sm font-semibold">Quantity</span>
          <div className="rounded-control border-line inline-flex items-center overflow-hidden border">
            <button
              type="button"
              onClick={() => setQuantity(Math.max(1, shownQuantity - 1))}
              disabled={shownQuantity <= 1}
              aria-label="Decrease quantity"
              className="text-ink hover:bg-petal grid size-11 place-items-center text-lg disabled:opacity-40"
            >
              −
            </button>
            <output
              aria-label="Quantity"
              className="text-ink w-10 text-center font-semibold tabular-nums"
            >
              {shownQuantity}
            </output>
            <button
              type="button"
              onClick={() => setQuantity(Math.min(maxQuantity, shownQuantity + 1))}
              disabled={shownQuantity >= maxQuantity}
              aria-label="Increase quantity"
              className="text-ink hover:bg-petal grid size-11 place-items-center text-lg disabled:opacity-40"
            >
              +
            </button>
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        <button
          type="button"
          onClick={onBuy}
          disabled={!canBuy}
          className="bg-rose hover:bg-rose-hover rounded-control h-14 w-full font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        >
          {canBuy ? "Buy now" : "Out of stock"}
        </button>
        {canBuy ? (
          <button
            type="button"
            onClick={onAdd}
            className="border-primary text-primary hover:bg-petal rounded-control h-14 w-full border bg-white font-semibold transition-colors"
          >
            Add to cart
          </button>
        ) : null}
        <p role="status" className="text-muted text-sm">
          {added ? (
            <>
              Added to your cart.{" "}
              <Link
                href="/cart"
                className="text-primary font-semibold underline underline-offset-4"
              >
                View cart
              </Link>
            </>
          ) : null}
        </p>
      </div>
    </div>
  );
}
