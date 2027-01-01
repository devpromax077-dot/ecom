"use client";

import { useState, useTransition, type FormEvent } from "react";
import { OrderSummary } from "@/components/orders/order-summary";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { trackOrderAction } from "@/server/actions/checkout";
import type { OrderView } from "@/server/queries/orders";

export function TrackOrderForm() {
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderView | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      number: String(form.get("number") ?? ""),
      phone: String(form.get("phone") ?? ""),
    };
    startTransition(async () => {
      const result = await trackOrderAction(payload);
      if (!result.ok) {
        setOrder(null);
        setFieldErrors(result.fieldErrors);
        setMessage(result.message);
        return;
      }
      setFieldErrors({});
      setMessage(null);
      setOrder(result.order);
    });
  }

  return (
    <div className="space-y-10">
      <form
        onSubmit={onSubmit}
        noValidate
        className="rounded-card grid max-w-xl gap-5 bg-white p-6 shadow-sm sm:p-8"
      >
        <Field
          id="number"
          label="Order number"
          error={fieldErrors.number}
          hint="For example LS-000123"
        >
          <input
            id="number"
            name="number"
            required
            autoCapitalize="characters"
            className={inputClass}
          />
        </Field>
        <Field id="phone" label="Mobile number used at checkout" error={fieldErrors.phone}>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            className={inputClass}
          />
        </Field>
        {message ? (
          <p role="alert" className="text-danger text-sm font-semibold">
            {message}
          </p>
        ) : null}
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Checking…" : "Track order"}
          </Button>
        </div>
      </form>

      {order ? (
        <section aria-label="Order status">
          <OrderSummary order={order} showPhone />
        </section>
      ) : null}
    </div>
  );
}
