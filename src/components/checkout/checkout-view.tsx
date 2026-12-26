"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { useCart } from "@/components/cart/cart-provider";
import { useCartPricing } from "@/components/cart/use-cart-pricing";
import { Button } from "@/components/ui/button";
import { Field, inputClass, selectClass, textareaClass } from "@/components/ui/field";
import { CITY_OPTIONS, OTHER_CITY } from "@/lib/cities";
import { formatPKR } from "@/lib/money";
import { placeOrderAction } from "@/server/actions/checkout";

/** A random key per checkout visit, so a double submit creates one order. */
function newIdempotencyKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function CheckoutView() {
  const router = useRouter();
  const cart = useCart();
  const [city, setCity] = useState("");
  const [otherCity, setOtherCity] = useState("");
  const idempotencyKey = useRef<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const cityName = city === OTHER_CITY ? otherCity.trim() : city;
  const { status, pricing, refresh } = useCartPricing(cityName || null);
  const priceReady = status === "ready" && pricing !== null;
  const canSubmit = !pending && priceReady && pricing?.canCheckout === true;

  if (!cart.ready) return <p className="text-muted mt-10">Loading your order…</p>;

  if (cart.lines.length === 0) {
    return (
      <div className="border-line rounded-card mt-10 border p-10 text-center">
        <p className="text-ink text-lg font-semibold">Your cart is empty.</p>
        <div className="mt-6">
          <Button href="/shop">Shop all products</Button>
        </div>
      </div>
    );
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pricing || !canSubmit) return;
    idempotencyKey.current ??= newIdempotencyKey();
    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "");
    const payload = {
      name: text("name"),
      phone: text("phone"),
      email: text("email"),
      city: cityName,
      line1: text("line1"),
      postalCode: text("postalCode"),
      notes: text("notes"),
      couponCode: cart.couponCode || null,
      expectedTotal: pricing.total,
      lines: cart.lines,
      idempotencyKey: idempotencyKey.current,
    };
    setFieldErrors({});
    setFormError(null);
    startTransition(async () => {
      const result = await placeOrderAction(payload);
      if (!result.ok) {
        setFieldErrors(result.fieldErrors);
        setFormError(result.message);
        if (result.code === "PRICE_CHANGED") refresh();
        return;
      }
      cart.clear();
      router.push(`/order/${result.number}?t=${encodeURIComponent(result.token)}`);
    });
  }

  const error = (key: string) => fieldErrors[key];

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-12"
    >
      <div className="grid gap-10">
        <section aria-labelledby="contact-heading" className="grid gap-5">
          <h2 id="contact-heading" className="text-h3">
            Contact
          </h2>
          <Field id="name" label="Full name" error={error("name")}>
            <input id="name" name="name" autoComplete="name" required className={inputClass} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              id="phone"
              label="Mobile number"
              error={error("phone")}
              hint="For example 03001234567"
            >
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                required
                className={inputClass}
              />
            </Field>
            <Field id="email" label="Email" error={error("email")}>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className={inputClass}
              />
            </Field>
          </div>
        </section>

        <section aria-labelledby="address-heading" className="grid gap-5">
          <h2 id="address-heading" className="text-h3">
            Delivery address
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="city" label="City" error={error("city")}>
              <select
                id="city"
                name="city"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                required
                className={selectClass}
              >
                <option value="">Choose a city</option>
                {CITY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>
            {city === OTHER_CITY ? (
              <Field id="otherCity" label="Your city">
                <input
                  id="otherCity"
                  value={otherCity}
                  onChange={(event) => setOtherCity(event.target.value)}
                  autoComplete="address-level2"
                  className={inputClass}
                />
              </Field>
            ) : null}
          </div>
          <Field
            id="line1"
            label="Street address"
            error={error("line1")}
            hint="House number, street and area"
          >
            <input
              id="line1"
              name="line1"
              autoComplete="address-line1"
              required
              className={inputClass}
            />
          </Field>
          <Field id="postalCode" label="Postal code (optional)" error={error("postalCode")}>
            <input
              id="postalCode"
              name="postalCode"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={5}
              className={inputClass}
            />
          </Field>
          <Field id="notes" label="Delivery notes (optional)" error={error("notes")}>
            <textarea id="notes" name="notes" maxLength={500} className={textareaClass} />
          </Field>
        </section>

        <section aria-labelledby="payment-heading" className="grid gap-3">
          <h2 id="payment-heading" className="text-h3">
            Payment
          </h2>
          <div className="border-primary bg-petal rounded-card border p-5">
            <p className="text-ink font-semibold">Cash on delivery</p>
            <p className="text-muted mt-1 text-sm">Pay the courier when your order arrives.</p>
          </div>
        </section>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start" aria-label="Order summary">
        <div className="border-line rounded-card space-y-5 border p-6">
          <ul className="divide-divider divide-y text-sm">
            {(pricing?.lines ?? []).map((line) => (
              <li
                key={`${line.productId}|${line.variantSku ?? ""}`}
                className="flex justify-between gap-4 py-3"
              >
                <span className="text-ink">
                  {line.name}
                  {line.variantTitle ? (
                    <span className="text-muted"> · {line.variantTitle}</span>
                  ) : null}
                  <span className="text-muted"> × {line.quantity}</span>
                </span>
                <span className="text-ink shrink-0 tabular-nums">{formatPKR(line.lineTotal)}</span>
              </li>
            ))}
          </ul>

          {pricing ? (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="tabular-nums">{formatPKR(pricing.subtotal)}</dd>
              </div>
              {pricing.discount > 0 ? (
                <div className="flex justify-between">
                  <dt className="text-muted">Discount</dt>
                  <dd className="tabular-nums">−{formatPKR(pricing.discount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-muted">Delivery{cityName ? ` to ${cityName}` : ""}</dt>
                <dd className="tabular-nums">
                  {pricing.shipping === 0 ? "Free" : formatPKR(pricing.shipping)}
                </dd>
              </div>
              <div className="border-divider flex justify-between border-t pt-3">
                <dt className="text-ink font-semibold">Total</dt>
                <dd className="text-ink text-lg font-semibold tabular-nums">
                  {formatPKR(pricing.total)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-muted text-sm">Calculating your total…</p>
          )}

          {status === "error" ? (
            <p role="alert" className="text-danger text-sm">
              We could not update your total.{" "}
              <button type="button" onClick={refresh} className="font-semibold underline">
                Try again
              </button>
            </p>
          ) : null}

          {pricing && !pricing.canCheckout ? (
            <p role="alert" className="text-danger text-sm">
              Some items or the discount code need attention.{" "}
              <Link href="/cart" className="font-semibold underline">
                Review your cart
              </Link>
              .
            </p>
          ) : null}

          {formError ? (
            <p role="alert" className="text-danger text-sm font-semibold">
              {formError}
            </p>
          ) : null}

          <Button type="submit" size="lg" className="w-full" disabled={!canSubmit}>
            {pending ? "Placing your order…" : "Place order"}
          </Button>
          <p className="text-muted text-xs">
            By placing your order you agree to our{" "}
            <Link href="/terms" className="underline">
              terms
            </Link>
            . We confirm each order by phone before dispatch.
          </p>
        </div>
      </aside>
    </form>
  );
}
