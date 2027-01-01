"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent } from "react";
import { useCart } from "@/components/cart/cart-provider";
import type { useCartPricing } from "@/components/cart/use-cart-pricing";
import { StoreImage } from "@/components/store/store-image";
import { lineKey } from "@/lib/cart-rules";
import { formatPKR } from "@/lib/money";
import { floatingClass, FloatingField } from "./floating-field";

type CartPricing = ReturnType<typeof useCartPricing>;

/** Items, discount code and totals. Rendered beside the form, and in a fold-out on phones. */
export function OrderSummary({ status, pricing, updating, refresh }: CartPricing) {
  const cart = useCart();
  const couponId = useId();
  const [code, setCode] = useState(cart.couponCode);
  const [removed, setRemoved] = useState("");
  const listRef = useRef<HTMLUListElement>(null);

  function onApplyCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    cart.setCouponCode(code);
  }

  if (!pricing) {
    return status === "error" ? (
      <RetryNote onRetry={refresh} />
    ) : (
      <p className="text-muted">Calculating your total…</p>
    );
  }

  // A removed product leaves the list at once; the amounts follow when the new price arrives.
  const inCart = new Set(cart.lines.map(lineKey));
  const items = pricing.lines.filter((line) => inCart.has(lineKey(line)));
  const count = items.reduce((total, line) => total + line.quantity, 0);

  function onRemove(key: string, name: string) {
    cart.remove(key);
    setRemoved(`${name} removed from your order.`);
    listRef.current?.focus();
  }

  return (
    <div className="space-y-6">
      <ul ref={listRef} tabIndex={-1} aria-label="Products" className="space-y-5 outline-none">
        {items.map((line) => (
          <li
            key={`${line.productId}|${line.variantSku ?? ""}`}
            className="flex items-center gap-4"
          >
            <div className="relative shrink-0">
              <div className="relative size-20 overflow-hidden rounded-xl border-2 border-white bg-[#f0f0f0] shadow-sm">
                {line.image ? <StoreImage src={line.image} alt="" sizes="80px" /> : null}
              </div>
              <span className="bg-primary absolute -top-2 -right-2 grid h-6 min-w-6 place-items-center rounded-lg px-1.5 text-xs font-bold text-white tabular-nums">
                <span className="sr-only">Quantity </span>
                {line.quantity}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-ink">{line.name}</p>
              {line.variantTitle ? <p className="text-muted text-sm">{line.variantTitle}</p> : null}
              {line.problemMessage ? (
                <p className="text-danger text-sm font-semibold">{line.problemMessage}</p>
              ) : null}
            </div>
            <div className="shrink-0 text-right">
              <p className="text-ink tabular-nums">{formatPKR(line.lineTotal)}</p>
              <button
                type="button"
                onClick={() => onRemove(lineKey(line), line.name)}
                className="text-muted hover:text-danger -mr-2 inline-flex min-h-9 cursor-pointer items-center px-2 text-sm underline underline-offset-4 transition-colors"
              >
                Remove<span className="sr-only"> {line.name}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>
      <p role="status" className="sr-only">
        {removed}
      </p>

      <form onSubmit={onApplyCoupon}>
        <div className="relative">
          <FloatingField id={couponId} label="Discount code">
            <input
              id={couponId}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder=" "
              autoComplete="off"
              maxLength={32}
              className={`${floatingClass} pr-24 uppercase`}
            />
          </FloatingField>
          <button
            type="submit"
            disabled={!code.trim()}
            className="border-divider text-ink hover:bg-petal disabled:text-muted absolute top-2 right-2 h-11 rounded-lg border bg-[#fafafa] px-3.5 font-semibold transition-colors"
          >
            Apply
          </button>
        </div>
        {pricing.coupon ? (
          <p
            role="status"
            className={`mt-2 text-sm ${pricing.coupon.applied ? "text-success" : "text-danger"}`}
          >
            {pricing.coupon.applied ? `${pricing.coupon.code} applied.` : pricing.coupon.message}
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

      <dl aria-busy={updating} className="text-ink space-y-2">
        <Row
          label={`Subtotal · ${count} ${count === 1 ? "item" : "items"}`}
          value={formatPKR(pricing.subtotal)}
          updating={updating}
        />
        {pricing.discount > 0 ? (
          <Row label="Discount" value={`−${formatPKR(pricing.discount)}`} updating={updating} />
        ) : null}
        <Row
          label="Shipping"
          value={pricing.shipping === 0 ? "Free" : formatPKR(pricing.shipping)}
          updating={updating}
        />
        <div className="flex items-baseline justify-between gap-4 pt-3 text-xl font-semibold">
          <dt>Total</dt>
          <dd className="tabular-nums">
            <span className="text-muted mr-2 text-sm font-normal">PKR</span>
            {updating ? <Updating /> : formatPKR(pricing.total)}
          </dd>
        </div>
      </dl>

      {status === "error" ? <RetryNote onRetry={refresh} /> : null}

      {!updating && !pricing.canCheckout ? (
        <p role="alert" className="text-danger text-sm">
          Some items or the discount code need attention.{" "}
          <Link href="/cart" className="font-semibold underline">
            Review your cart
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}

function Row({ label, value, updating }: { label: string; value: string; updating: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{label}</dt>
      <dd className="tabular-nums">{updating ? <Updating /> : value}</dd>
    </div>
  );
}

/** Stands in for an amount that is being worked out again. */
function Updating() {
  return (
    <span className="bg-divider inline-block h-4 w-16 animate-pulse rounded-full align-middle">
      <span className="sr-only">Updating</span>
    </span>
  );
}

function RetryNote({ onRetry }: { onRetry: () => void }) {
  return (
    <p role="alert" className="text-danger text-sm">
      We could not update your total.{" "}
      <button type="button" onClick={onRetry} className="font-semibold underline">
        Try again
      </button>
    </p>
  );
}
