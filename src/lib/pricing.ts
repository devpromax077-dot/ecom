/**
 * Pure pricing rules. The server is the only authority for prices; these
 * functions are called by the order service and by the cart price endpoint.
 */

export type CouponType = "percent" | "fixed" | "free_shipping";

export type CouponRule = {
  type: CouponType;
  value: number;
  minSubtotal: number;
  maxDiscount: number | null;
  startsAt: Date | null;
  endsAt: Date | null;
  active: boolean;
  usageLimit: number | null;
  usedCount: number;
};

export type CouponFailure = "inactive" | "not_started" | "expired" | "min_subtotal" | "exhausted";

export type CouponResult =
  { ok: true; discount: number; freeShipping: boolean } | { ok: false; reason: CouponFailure };

export type ShippingRule = {
  flatRate: number;
  freeThreshold: number | null;
};

export const DEFAULT_SHIPPING: ShippingRule = { flatRate: 250, freeThreshold: 3000 };

/** Sale price applies only when it is a valid discount on the regular price. */
export function effectiveUnitPrice(regular: number, sale: number | null | undefined): number {
  if (sale === null || sale === undefined) return regular;
  return sale >= 0 && sale < regular ? sale : regular;
}

export function evaluateCoupon(coupon: CouponRule, subtotal: number, now: Date): CouponResult {
  if (!coupon.active) return { ok: false, reason: "inactive" };
  if (coupon.startsAt && now < coupon.startsAt) return { ok: false, reason: "not_started" };
  if (coupon.endsAt && now > coupon.endsAt) return { ok: false, reason: "expired" };
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { ok: false, reason: "exhausted" };
  }
  if (subtotal < coupon.minSubtotal) return { ok: false, reason: "min_subtotal" };

  if (coupon.type === "free_shipping") {
    return { ok: true, discount: 0, freeShipping: true };
  }

  let discount =
    coupon.type === "percent"
      ? Math.floor((subtotal * coupon.value) / 100)
      : Math.min(coupon.value, subtotal);

  if (coupon.maxDiscount !== null) discount = Math.min(discount, coupon.maxDiscount);
  return { ok: true, discount: Math.max(0, discount), freeShipping: false };
}

export function computeShipping(
  subtotal: number,
  rule: ShippingRule,
  freeShipping = false,
): number {
  if (freeShipping) return 0;
  if (rule.freeThreshold !== null && subtotal >= rule.freeThreshold) return 0;
  return rule.flatRate;
}

export type CityOverride = { city: string; flatRate: number };

/** A city-specific flat rate replaces the default rate; the free-shipping threshold still applies. */
export function resolveShippingRule(
  base: ShippingRule,
  overrides: CityOverride[],
  city: string,
): ShippingRule {
  const wanted = city.trim().toLowerCase();
  const match = overrides.find((override) => override.city.trim().toLowerCase() === wanted);
  return match ? { ...base, flatRate: match.flatRate } : base;
}

export function computeTotals(input: { subtotal: number; discount: number; shipping: number }) {
  const total = Math.max(0, input.subtotal - input.discount + input.shipping);
  return { ...input, total };
}
