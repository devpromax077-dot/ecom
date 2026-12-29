"use client";

import { useCallback, useEffect, useState } from "react";
import type { CartPricing } from "@/server/services/cart";
import { useCart } from "@/components/cart/cart-provider";

export type PricingState = {
  status: "loading" | "ready" | "error";
  /** The last good price. It stays on screen while a newer one is loading. */
  pricing: CartPricing | null;
  /** True while `pricing` is for an older cart, city or code than the current one. */
  updating: boolean;
  refresh: () => void;
};

/** Prices the current cart on the server. Each change cancels the request before it. */
export function useCartPricing(city?: string | null): PricingState {
  const { ready, lines, couponCode } = useCart();
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{
    status: PricingState["status"];
    pricing: CartPricing | null;
    pricedKey: string | null;
  }>({ status: "loading", pricing: null, pricedKey: null });
  const key = JSON.stringify({ lines, couponCode, city: city ?? null, revision });

  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    const body = JSON.parse(key) as {
      lines: unknown;
      couponCode: string;
      city: string | null;
    };

    fetch("/api/cart/price", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lines: body.lines,
        couponCode: body.couponCode || null,
        city: body.city,
      }),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("pricing failed");
        return (await response.json()) as CartPricing;
      })
      .then((pricing) => setState({ status: "ready", pricing, pricedKey: key }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof Error && error.name === "AbortError") return;
        setState((prev) => ({ status: "error", pricing: prev.pricing, pricedKey: key }));
      });

    return () => controller.abort();
  }, [ready, key]);

  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  return {
    status: state.status,
    pricing: state.pricing,
    updating: state.pricedKey !== key,
    refresh,
  };
}
