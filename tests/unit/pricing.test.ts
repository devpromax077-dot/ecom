import { describe, expect, it } from "vitest";
import {
  computeShipping,
  computeTotals,
  DEFAULT_SHIPPING,
  effectiveUnitPrice,
  evaluateCoupon,
  type CouponRule,
} from "@/lib/pricing";

const now = new Date("2026-06-01T00:00:00Z");
const base: CouponRule = {
  type: "percent",
  value: 10,
  minSubtotal: 0,
  maxDiscount: null,
  startsAt: null,
  endsAt: null,
  active: true,
  usageLimit: null,
  usedCount: 0,
};

describe("effectiveUnitPrice", () => {
  it("uses the sale price only when it is a real discount", () => {
    expect(effectiveUnitPrice(1000, 800)).toBe(800);
    expect(effectiveUnitPrice(1000, null)).toBe(1000);
    expect(effectiveUnitPrice(1000, 1000)).toBe(1000);
    expect(effectiveUnitPrice(1000, 1200)).toBe(1000);
    expect(effectiveUnitPrice(1000, -5)).toBe(1000);
  });
});

describe("evaluateCoupon", () => {
  it("applies a percentage, rounded down", () => {
    expect(evaluateCoupon(base, 1999, now)).toEqual({
      ok: true,
      discount: 199,
      freeShipping: false,
    });
  });

  it("caps percentage discounts at maxDiscount", () => {
    const capped = { ...base, value: 50, maxDiscount: 300 };
    expect(evaluateCoupon(capped, 2000, now)).toMatchObject({ ok: true, discount: 300 });
  });

  it("never discounts more than the subtotal for fixed coupons", () => {
    const fixed = { ...base, type: "fixed" as const, value: 500 };
    expect(evaluateCoupon(fixed, 300, now)).toMatchObject({ ok: true, discount: 300 });
  });

  it("grants free shipping without a money discount", () => {
    const free = { ...base, type: "free_shipping" as const, value: 0 };
    expect(evaluateCoupon(free, 1000, now)).toEqual({ ok: true, discount: 0, freeShipping: true });
  });

  it("rejects inactive, not-yet-started, expired, exhausted and small-cart coupons", () => {
    expect(evaluateCoupon({ ...base, active: false }, 1000, now)).toEqual({
      ok: false,
      reason: "inactive",
    });
    expect(evaluateCoupon({ ...base, startsAt: new Date("2026-07-01") }, 1000, now)).toEqual({
      ok: false,
      reason: "not_started",
    });
    expect(evaluateCoupon({ ...base, endsAt: new Date("2026-05-01") }, 1000, now)).toEqual({
      ok: false,
      reason: "expired",
    });
    expect(evaluateCoupon({ ...base, usageLimit: 5, usedCount: 5 }, 1000, now)).toEqual({
      ok: false,
      reason: "exhausted",
    });
    expect(evaluateCoupon({ ...base, minSubtotal: 2000 }, 1999, now)).toEqual({
      ok: false,
      reason: "min_subtotal",
    });
  });
});

describe("shipping and totals", () => {
  it("charges the flat rate below the free-shipping threshold", () => {
    expect(computeShipping(2999, DEFAULT_SHIPPING)).toBe(250);
  });

  it("waives shipping at or above the threshold, or when a coupon grants it", () => {
    expect(computeShipping(3000, DEFAULT_SHIPPING)).toBe(0);
    expect(computeShipping(500, DEFAULT_SHIPPING, true)).toBe(0);
  });

  it("computes totals and never goes negative", () => {
    expect(computeTotals({ subtotal: 1000, discount: 100, shipping: 250 }).total).toBe(1150);
    expect(computeTotals({ subtotal: 100, discount: 500, shipping: 0 }).total).toBe(0);
  });
});
