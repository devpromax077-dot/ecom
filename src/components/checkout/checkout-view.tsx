"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useCart } from "@/components/cart/cart-provider";
import { useCartPricing } from "@/components/cart/use-cart-pricing";
import { Button } from "@/components/ui/button";
import { describedBy } from "@/components/ui/field";
import { CITY_SUGGESTIONS } from "@/lib/cities";
import { formatPKR } from "@/lib/money";
import { placeOrderAction } from "@/server/actions/checkout";
import { BrandLink, CartBackLink, CheckoutHeader } from "./checkout-brand";
import { floatingClass, FloatingField } from "./floating-field";
import { OrderSummary } from "./order-summary";
import { readSavedDetails, writeSavedDetails } from "./saved-details";

const heading = "font-sans text-xl font-semibold lg:text-2xl";

/** The order fields as they appear on the page, top to bottom, for moving focus to an error. */
const FIELD_ORDER = ["email", "name", "line1", "city", "postalCode", "phone", "notes"];

/** How long typing must stop before the delivery price is worked out for the city. */
const CITY_PAUSE_MS = 500;

/** A random key per checkout visit, so a double submit creates one order. */
function newIdempotencyKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function CheckoutView() {
  const cart = useCart();

  if (!cart.ready) {
    return (
      <>
        <CheckoutHeader />
        <p className="text-muted px-4 py-16 text-center">Loading your order…</p>
      </>
    );
  }

  if (cart.lines.length === 0) {
    return (
      <>
        <CheckoutHeader />
        <div className="px-4 py-24 text-center">
          <p className="text-ink text-lg font-semibold">Your cart is empty.</p>
          <div className="mt-6">
            <Button href="/shop">Shop all products</Button>
          </div>
        </div>
      </>
    );
  }

  return <CheckoutForm />;
}

/** Mounted only in the browser with a filled cart, so saved details can be read straight away. */
function CheckoutForm() {
  const router = useRouter();
  const cart = useCart();
  const [saved] = useState(readSavedDetails);
  const [city, setCity] = useState(saved?.city ?? "");
  const [pricedCity, setPricedCity] = useState(city);
  const idempotencyKey = useRef<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Delivery is priced for the city once typing pauses, not on every letter.
  useEffect(() => {
    const timer = window.setTimeout(() => setPricedCity(city.trim()), CITY_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [city]);
  const cartPricing = useCartPricing(pricedCity || null);
  const { status, pricing, updating, refresh } = cartPricing;
  const canSubmit = !pending && !updating && status === "ready" && pricing?.canCheckout === true;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pricing || !canSubmit) return;
    idempotencyKey.current ??= newIdempotencyKey();
    const element = event.currentTarget;
    const form = new FormData(element);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const payload = {
      name: `${text("firstName")} ${text("lastName")}`.trim(),
      phone: text("phone"),
      email: text("email"),
      city: city.trim(),
      line1: text("line1"),
      postalCode: text("postalCode"),
      notes: text("notes"),
      couponCode: cart.couponCode || null,
      expectedTotal: pricing.total,
      lines: cart.lines,
      idempotencyKey: idempotencyKey.current,
    };
    const remember = form.get("remember") === "on";
    setFieldErrors({});
    setFormError(null);
    startTransition(async () => {
      const result = await placeOrderAction(payload);
      if (!result.ok) {
        setFieldErrors(result.fieldErrors);
        setFormError(result.message);
        const first = FIELD_ORDER.find((key) => result.fieldErrors[key]);
        if (first) {
          element.querySelector<HTMLElement>(`#${first === "name" ? "lastName" : first}`)?.focus();
        }
        if (result.code === "PRICE_CHANGED") refresh();
        return;
      }
      writeSavedDetails(
        remember
          ? {
              email: payload.email,
              firstName: text("firstName"),
              lastName: text("lastName"),
              phone: payload.phone,
              line1: payload.line1,
              city: payload.city,
              postalCode: payload.postalCode,
            }
          : null,
      );
      cart.clear();
      router.push(`/order/${result.number}?t=${encodeURIComponent(result.token)}`);
    });
  }

  /** Everything a control needs to be linked to its label, hint and error. */
  const control = (id: string, errorKey = id, hint?: string) => ({
    id,
    name: id,
    placeholder: " ",
    className: floatingClass,
    "aria-invalid": fieldErrors[errorKey] ? true : undefined,
    "aria-describedby": describedBy(id, fieldErrors[errorKey], fieldErrors[errorKey] ? "" : hint),
  });

  const phoneHint = "We call this number to confirm your order. For example 03001234567.";

  return (
    <>
      <CheckoutHeader className="lg:hidden" />
      <div className="grid flex-1 content-start lg:grid-cols-[56fr_44fr] lg:content-stretch">
        <details className="group border-divider bg-surface border-b lg:hidden">
          <summary className="text-ink flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 px-4 sm:px-6 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2 font-semibold">
              Order summary
              <Chevron className="transition-transform group-open:rotate-180" />
            </span>
            <span className="text-lg font-semibold tabular-nums">
              {pricing && !updating ? formatPKR(pricing.total) : "Updating…"}
            </span>
          </summary>
          <div className="px-4 pt-3 pb-8 sm:px-6">
            <OrderSummary {...cartPricing} />
          </div>
        </details>

        <div className="px-4 py-8 sm:px-6 lg:px-12 lg:py-12">
          <form
            onSubmit={onSubmit}
            noValidate
            className="mx-auto grid max-w-[626px] gap-10 lg:mr-0 lg:ml-auto"
          >
            <section aria-labelledby="contact-heading" className="grid gap-3.5">
              <h2 id="contact-heading" className={heading}>
                Contact
              </h2>
              <FloatingField id="email" label="Email" error={fieldErrors.email}>
                <input
                  {...control("email")}
                  type="email"
                  autoComplete="email"
                  required
                  defaultValue={saved?.email}
                />
              </FloatingField>
            </section>

            <section aria-labelledby="delivery-heading" className="grid gap-3.5">
              <h2 id="delivery-heading" className={heading}>
                Delivery
              </h2>
              <div className="bg-surface flex h-15 flex-col justify-center rounded-xl border border-[#d0cbc6] px-3.5">
                <span className="text-muted text-xs">Country/Region</span>
                <span className="text-ink leading-snug">Pakistan</span>
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <FloatingField id="firstName" label="First name (optional)">
                  <input
                    {...control("firstName")}
                    autoComplete="given-name"
                    maxLength={60}
                    defaultValue={saved?.firstName}
                  />
                </FloatingField>
                <FloatingField id="lastName" label="Last name" error={fieldErrors.name}>
                  <input
                    {...control("lastName", "name")}
                    autoComplete="family-name"
                    maxLength={59}
                    required
                    defaultValue={saved?.lastName}
                  />
                </FloatingField>
              </div>
              <FloatingField
                id="line1"
                label="Address"
                error={fieldErrors.line1}
                hint="House number, street and area"
              >
                <input
                  {...control("line1", "line1", "hint")}
                  autoComplete="street-address"
                  required
                  defaultValue={saved?.line1}
                />
              </FloatingField>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <FloatingField id="city" label="City" error={fieldErrors.city}>
                  <input
                    {...control("city")}
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    list="city-suggestions"
                    autoComplete="address-level2"
                    maxLength={80}
                    required
                  />
                  <datalist id="city-suggestions">
                    {CITY_SUGGESTIONS.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                </FloatingField>
                <FloatingField
                  id="postalCode"
                  label="Postal code (optional)"
                  error={fieldErrors.postalCode}
                >
                  <input
                    {...control("postalCode")}
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={5}
                    defaultValue={saved?.postalCode}
                  />
                </FloatingField>
              </div>
              <FloatingField id="phone" label="Phone" error={fieldErrors.phone} hint={phoneHint}>
                <input
                  {...control("phone", "phone", "hint")}
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  required
                  defaultValue={saved?.phone}
                />
              </FloatingField>
              <FloatingField id="notes" label="Delivery notes (optional)" error={fieldErrors.notes}>
                <textarea
                  {...control("notes")}
                  maxLength={500}
                  className={`${floatingClass} h-24 resize-y`}
                />
              </FloatingField>
              <label className="text-ink flex min-h-11 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  name="remember"
                  defaultChecked={saved !== null}
                  className="accent-primary size-5"
                />
                Save this information for next time
              </label>
            </section>

            <section aria-labelledby="shipping-heading" className="grid gap-3.5">
              <h2 id="shipping-heading" className={heading}>
                Shipping method
              </h2>
              <Choice
                title="Standard delivery"
                text={pricedCity ? `To ${pricedCity}` : "Enter your city to confirm the price"}
                value={
                  pricing && !updating
                    ? pricing.shipping === 0
                      ? "Free"
                      : formatPKR(pricing.shipping)
                    : null
                }
              />
            </section>

            <section aria-labelledby="payment-heading" className="grid gap-3.5">
              <h2 id="payment-heading" className={heading}>
                Payment
              </h2>
              <Choice
                title="Cash on delivery (COD)"
                text="Pay the courier when your order arrives"
              />
            </section>

            <div className="grid gap-4">
              {formError ? (
                <p role="alert" className="text-danger font-semibold">
                  {formError}
                </p>
              ) : null}
              {pricing && !updating && !pricing.canCheckout ? (
                <p className="text-danger text-sm">
                  Some items or the discount code need attention.{" "}
                  <Link href="/cart" className="font-semibold underline">
                    Review your cart
                  </Link>
                  .
                </p>
              ) : null}
              <button
                type="submit"
                disabled={!canSubmit}
                className="bg-rose hover:bg-rose-hover h-15 w-full cursor-pointer rounded-xl text-lg font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pending ? "Placing your order…" : "Complete order"}
              </button>
              <p className="text-muted text-sm">
                By placing your order you agree to our{" "}
                <Link href="/terms" className="underline">
                  terms
                </Link>
                . We confirm each order by phone before dispatch.
              </p>
            </div>

            <nav
              aria-label="Policies"
              className="border-divider text-muted flex flex-wrap gap-x-5 border-t pt-3 text-sm"
            >
              {[
                { label: "Refund policy", href: "/returns-policy" },
                { label: "Shipping", href: "/shipping-policy" },
                { label: "Privacy policy", href: "/privacy-policy" },
                { label: "Contact", href: "/contact" },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="hover:text-ink inline-flex min-h-11 items-center underline underline-offset-4"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </form>
        </div>

        <aside
          aria-label="Order summary"
          className="border-divider bg-surface hidden border-l px-12 py-12 lg:block"
        >
          <div className="sticky top-12 max-w-[500px]">
            <div className="mb-10 grid grid-cols-[2.75rem_1fr_2.75rem] items-center">
              <span />
              <BrandLink variant="full" className="h-40" />
              <div className="justify-self-end">
                <CartBackLink />
              </div>
            </div>
            <OrderSummary {...cartPricing} />
          </div>
        </aside>
      </div>
    </>
  );
}

/** The single available option, shown as already chosen. */
function Choice({ title, text, value }: { title: string; text: string; value?: string | null }) {
  return (
    <div className="border-primary flex items-center gap-3.5 rounded-xl border bg-white px-4 py-3.5">
      <span
        aria-hidden="true"
        className="border-primary size-5 shrink-0 rounded-full border-[6px]"
      />
      <div className="min-w-0 flex-1">
        <p className="text-ink">{title}</p>
        <p className="text-muted text-sm">{text}</p>
      </div>
      {value ? <p className="text-ink font-semibold tabular-nums">{value}</p> : null}
    </div>
  );
}

function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 8"
      className={`h-2 w-3 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="m1 1.5 5 5 5-5" />
    </svg>
  );
}
