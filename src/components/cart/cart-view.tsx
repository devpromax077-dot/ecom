"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useCart } from "@/components/cart/cart-provider";
import { useCartPricing } from "@/components/cart/use-cart-pricing";
import { StoreImage } from "@/components/store/store-image";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { lineKey, MAX_QUANTITY } from "@/lib/cart-rules";
import { formatPKR } from "@/lib/money";

export function CartView() {
  const cart = useCart();
  const { status, pricing, refresh } = useCartPricing(null);
  const [code, setCode] = useState(cart.couponCode);

  if (!cart.ready) return <CartSkeleton />;

  if (cart.lines.length === 0) {
    return (
      <div className="rounded-card mt-8 bg-white p-10 text-center shadow-sm">
        <p className="text-ink text-lg font-semibold">Your cart is empty.</p>
        <p className="text-muted mt-2">Find a routine that suits your skin and add it here.</p>
        <div className="mt-6">
          <Button href="/shop">Shop all products</Button>
        </div>
      </div>
    );
  }

  if (!pricing) {
    if (status === "error") {
      return (
        <div role="alert" className="mt-10 space-y-4">
          <p className="text-danger font-semibold">
            We could not load your cart. Check your connection and try again.
          </p>
          <Button variant="secondary" onClick={refresh}>
            Try again
          </Button>
        </div>
      );
    }
    return <CartSkeleton />;
  }

  const freeShipping = pricing.freeThreshold;
  const progress =
    freeShipping && freeShipping > 0
      ? Math.min(100, Math.round((pricing.subtotal / freeShipping) * 100))
      : 100;

  function onApplyCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    cart.setCouponCode(code);
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
      <section aria-label="Items in your cart" className="min-w-0">
        <ul className="divide-divider rounded-card divide-y bg-white px-4 shadow-sm sm:px-6">
          {pricing.lines.map((line) => {
            const key = lineKey(line);
            const maxQuantity = Math.min(MAX_QUANTITY, Math.max(line.available, 0));
            return (
              <li key={key} className="flex gap-3 py-5 sm:gap-4 sm:py-6">
                <Link
                  href={`/products/${line.slug}`}
                  aria-label={line.name}
                  className="bg-surface rounded-control relative block size-20 shrink-0 overflow-hidden sm:size-28"
                >
                  {line.image ? <StoreImage src={line.image} alt="" sizes="112px" /> : null}
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/products/${line.slug}`}
                      className="text-ink min-w-0 font-semibold hover:underline"
                    >
                      {line.name}
                    </Link>
                    <p className="text-ink shrink-0 font-semibold tabular-nums">
                      {formatPKR(line.lineTotal)}
                    </p>
                  </div>
                  {line.variantTitle ? (
                    <p className="text-muted text-sm">{line.variantTitle}</p>
                  ) : null}
                  <p className="text-muted mt-1 text-sm tabular-nums">
                    {formatPKR(line.unitPrice)} each
                  </p>
                  {line.problemMessage ? (
                    <p role="alert" className="text-danger mt-2 text-sm font-semibold">
                      {line.problemMessage}
                    </p>
                  ) : null}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:justify-start">
                    <div className="rounded-control border-line inline-flex items-center overflow-hidden border">
                      <button
                        type="button"
                        onClick={() => cart.setQuantity(key, line.quantity - 1)}
                        disabled={line.quantity <= 1}
                        aria-label={`Decrease quantity of ${line.name}`}
                        className="text-ink hover:bg-petal grid size-10 place-items-center disabled:opacity-40"
                      >
                        −
                      </button>
                      <span className="text-ink w-8 text-center text-sm font-semibold tabular-nums">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => cart.setQuantity(key, line.quantity + 1)}
                        disabled={line.quantity >= maxQuantity}
                        aria-label={`Increase quantity of ${line.name}`}
                        className="text-ink hover:bg-petal grid size-10 place-items-center disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => cart.remove(key)}
                      className="text-primary min-h-10 text-sm font-semibold underline underline-offset-4"
                    >
                      Remove<span className="sr-only"> {line.name}</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <aside className="lg:sticky lg:top-28 lg:self-start" aria-label="Order summary">
        <div className="rounded-card space-y-5 bg-white p-5 shadow-sm sm:p-6">
          {freeShipping ? (
            <div>
              <p className="text-ink text-sm font-semibold">
                {pricing.amountToFreeShipping && pricing.amountToFreeShipping > 0
                  ? `Add ${formatPKR(pricing.amountToFreeShipping)} more for free delivery.`
                  : "You qualify for free delivery."}
              </p>
              <div className="bg-divider mt-3 h-2 overflow-hidden rounded-full" aria-hidden="true">
                <div
                  className="bg-rose h-full transition-[width] duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : null}

          <dl className="space-y-2 text-sm">
            <Row label="Subtotal" value={formatPKR(pricing.subtotal)} />
            {pricing.discount > 0 ? (
              <Row label="Discount" value={`−${formatPKR(pricing.discount)}`} />
            ) : null}
            <Row
              label="Delivery"
              value={pricing.shipping === 0 ? "Free" : formatPKR(pricing.shipping)}
            />
            <Row
              label="Total"
              value={formatPKR(pricing.total)}
              strong
              className="border-divider border-t pt-3"
            />
          </dl>
          <p className="text-muted text-xs">Delivery is confirmed by city at checkout.</p>

          <form onSubmit={onApplyCoupon} className="space-y-2">
            <label htmlFor="coupon" className="text-ink text-sm font-semibold">
              Discount code
            </label>
            <div className="flex gap-2">
              <input
                id="coupon"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                autoComplete="off"
                maxLength={32}
                className={`${inputClass} mt-0! h-12 min-w-0 uppercase`}
              />
              <Button type="submit" variant="secondary" size="md">
                Apply
              </Button>
            </div>
            {pricing.coupon ? (
              <p
                role="status"
                className={`text-sm ${pricing.coupon.applied ? "text-success" : "text-danger"}`}
              >
                {pricing.coupon.applied
                  ? `${pricing.coupon.code} applied.`
                  : pricing.coupon.message}
                {cart.couponCode ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCode("");
                      cart.setCouponCode("");
                    }}
                    className="ms-3 font-semibold underline underline-offset-4"
                  >
                    Remove code
                  </button>
                ) : null}
              </p>
            ) : null}
          </form>

          {pricing.canCheckout ? (
            <Button href="/checkout" size="lg" className="w-full">
              Checkout
            </Button>
          ) : (
            <div className="space-y-2">
              <Button size="lg" className="w-full" disabled>
                Checkout
              </Button>
              <p className="text-danger text-sm">
                Fix the items and discount code above to continue to checkout.
              </p>
            </div>
          )}
          <p className="text-muted text-sm">Cash on delivery. Pay when your order arrives.</p>
        </div>
      </aside>
    </div>
  );
}

function Row({
  label,
  value,
  strong = false,
  className = "",
}: {
  label: string;
  value: string;
  strong?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${className}`}>
      <dt className={strong ? "text-ink font-semibold" : "text-muted"}>{label}</dt>
      <dd className={`tabular-nums ${strong ? "text-ink text-lg font-semibold" : "text-ink"}`}>
        {value}
      </dd>
    </div>
  );
}

function CartSkeleton() {
  return (
    <div className="mt-8 space-y-4" aria-hidden="true">
      <div className="bg-surface rounded-card h-28 animate-pulse" />
      <div className="bg-surface rounded-card h-28 animate-pulse" />
    </div>
  );
}
