import { describe, expect, it } from "vitest";
import { clampQuantity, lineKey, mergeLines, MAX_LINES, MAX_QUANTITY } from "@/lib/cart-rules";
import { CITY_OPTIONS, OTHER_CITY } from "@/lib/cities";
import { canViewOrder, signOrderAccess, verifyOrderAccess } from "@/lib/order-access";
import { DEFAULT_SHIPPING, computeShipping, resolveShippingRule } from "@/lib/pricing";
import { safeNextPath } from "@/lib/safe-next";
import { checkoutSchema, trackingSchema } from "@/validation/checkout";

const PRODUCT = "64b7f0a1c2d3e4f5a6b7c8d9";
const OTHER_PRODUCT = "64b7f0a1c2d3e4f5a6b7c8da";

describe("cart lines", () => {
  it("keys a line by product and option", () => {
    expect(lineKey({ productId: PRODUCT, variantSku: null })).not.toBe(
      lineKey({ productId: PRODUCT, variantSku: "SKU-50" }),
    );
  });

  it("adds matching lines together and keeps different options apart", () => {
    const merged = mergeLines(
      [{ productId: PRODUCT, variantSku: "SKU-50", quantity: 1 }],
      [
        { productId: PRODUCT, variantSku: "SKU-50", quantity: 2 },
        { productId: PRODUCT, variantSku: "SKU-100", quantity: 1 },
      ],
    );
    expect(merged).toEqual([
      { productId: PRODUCT, variantSku: "SKU-50", quantity: 3 },
      { productId: PRODUCT, variantSku: "SKU-100", quantity: 1 },
    ]);
  });

  it("caps a merged quantity at the maximum", () => {
    const merged = mergeLines(
      [{ productId: PRODUCT, variantSku: null, quantity: 90 }],
      [{ productId: PRODUCT, variantSku: null, quantity: 50 }],
    );
    expect(merged[0].quantity).toBe(MAX_QUANTITY);
  });

  it("keeps at most the maximum number of lines", () => {
    const many = Array.from({ length: MAX_LINES + 10 }, (_, index) => ({
      productId: PRODUCT,
      variantSku: `SKU-${index}`,
      quantity: 1,
    }));
    expect(mergeLines([], many)).toHaveLength(MAX_LINES);
  });

  it("clamps quantities to whole numbers from 1 to the maximum", () => {
    expect(clampQuantity(Number.NaN)).toBe(1);
    expect(clampQuantity(0)).toBe(1);
    expect(clampQuantity(2.7)).toBe(2);
    expect(clampQuantity(500)).toBe(MAX_QUANTITY);
  });

  it("only merges lines for the same product", () => {
    const merged = mergeLines(
      [{ productId: PRODUCT, variantSku: null, quantity: 1 }],
      [{ productId: OTHER_PRODUCT, variantSku: null, quantity: 1 }],
    );
    expect(merged).toHaveLength(2);
  });
});

describe("city shipping", () => {
  it("applies a city rate, ignoring case and spaces", () => {
    const rule = resolveShippingRule(
      DEFAULT_SHIPPING,
      [{ city: "Lahore", flatRate: 150 }],
      " lahore ",
    );
    expect(rule.flatRate).toBe(150);
  });

  it("falls back to the default rate for other cities", () => {
    const rule = resolveShippingRule(
      DEFAULT_SHIPPING,
      [{ city: "Lahore", flatRate: 150 }],
      "Karachi",
    );
    expect(rule).toEqual(DEFAULT_SHIPPING);
  });

  it("keeps the free-shipping threshold for a city rate", () => {
    const rule = resolveShippingRule(
      DEFAULT_SHIPPING,
      [{ city: "Lahore", flatRate: 150 }],
      "Lahore",
    );
    expect(computeShipping(2000, rule)).toBe(150);
    expect(computeShipping(3000, rule)).toBe(0);
  });
});

describe("order access", () => {
  const secret = "test-secret-value-that-is-long-enough";

  it("accepts the token issued for that order only", () => {
    const token = signOrderAccess("LS-000001", secret);
    expect(verifyOrderAccess("LS-000001", token, secret)).toBe(true);
    expect(verifyOrderAccess("LS-000002", token, secret)).toBe(false);
    expect(verifyOrderAccess("LS-000001", token, "another-secret-value-entirely")).toBe(false);
    expect(verifyOrderAccess("LS-000001", null, secret)).toBe(false);
    expect(verifyOrderAccess("LS-000001", "short", secret)).toBe(false);
  });

  it("lets the buyer see their own order and nobody else's without the token", () => {
    const token = signOrderAccess("LS-000001", secret);
    const order = { number: "LS-000001", userId: "user-a" };
    expect(canViewOrder(order, { userId: "user-a", token: null }, secret)).toBe(true);
    expect(canViewOrder(order, { userId: "user-b", token: null }, secret)).toBe(false);
    expect(canViewOrder(order, { userId: null, token: null }, secret)).toBe(false);
    expect(canViewOrder(order, { userId: null, token }, secret)).toBe(true);
    expect(canViewOrder(order, { userId: "user-b", token }, secret)).toBe(true);
  });

  it("never lets a guest order be viewed by a signed-out viewer with no token", () => {
    const order = { number: "LS-000009", userId: null };
    expect(canViewOrder(order, { userId: null, token: null }, secret)).toBe(false);
  });
});

const validCheckout = {
  name: "Ayesha Khan",
  phone: "03001234567",
  email: "ayesha@example.com",
  city: "Lahore",
  line1: "House 1, Street 2",
  postalCode: "54000",
  notes: "",
  couponCode: null,
  expectedTotal: 1000,
  lines: [{ productId: PRODUCT, variantSku: null, quantity: 2 }],
  idempotencyKey: "abcdefgh12345678",
};

describe("checkout validation", () => {
  it("accepts a complete order", () => {
    expect(checkoutSchema.safeParse(validCheckout).success).toBe(true);
  });

  it("accepts an empty postal code", () => {
    expect(checkoutSchema.safeParse({ ...validCheckout, postalCode: "" }).success).toBe(true);
  });

  it("rejects an invalid phone number and names the field", () => {
    const result = checkoutSchema.safeParse({ ...validCheckout, phone: "12345" });
    expect(result.success).toBe(false);
    expect(result.error?.issues.some((issue) => issue.path[0] === "phone")).toBe(true);
  });

  it("rejects an empty cart and out-of-range quantities", () => {
    expect(checkoutSchema.safeParse({ ...validCheckout, lines: [] }).success).toBe(false);
    expect(
      checkoutSchema.safeParse({
        ...validCheckout,
        lines: [{ productId: PRODUCT, variantSku: null, quantity: 0 }],
      }).success,
    ).toBe(false);
    expect(
      checkoutSchema.safeParse({
        ...validCheckout,
        lines: [{ productId: PRODUCT, variantSku: null, quantity: MAX_QUANTITY + 1 }],
      }).success,
    ).toBe(false);
  });

  it("rejects a short idempotency key", () => {
    expect(checkoutSchema.safeParse({ ...validCheckout, idempotencyKey: "short" }).success).toBe(
      false,
    );
  });

  it("rejects a product id that is not an object id", () => {
    expect(
      checkoutSchema.safeParse({
        ...validCheckout,
        lines: [{ productId: "not-an-id", variantSku: null, quantity: 1 }],
      }).success,
    ).toBe(false);
  });
});

describe("order tracking validation", () => {
  it("normalises the order number to upper case", () => {
    const parsed = trackingSchema.parse({ number: " ls-000001 ", phone: "03001234567" });
    expect(parsed.number).toBe("LS-000001");
  });

  it("rejects malformed order numbers", () => {
    expect(trackingSchema.safeParse({ number: "LS-1", phone: "03001234567" }).success).toBe(false);
    expect(trackingSchema.safeParse({ number: "ORDER-000001", phone: "03001234567" }).success).toBe(
      false,
    );
  });
});

describe("delivery cities", () => {
  it("lists each city once and ends with the free-text option", () => {
    expect(new Set(CITY_OPTIONS).size).toBe(CITY_OPTIONS.length);
    expect(CITY_OPTIONS[CITY_OPTIONS.length - 1]).toBe(OTHER_CITY);
  });
});

describe("safe redirects after sign-in", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/account/orders/LS-000001")).toBe("/account/orders/LS-000001");
  });

  it("falls back for external and protocol-relative targets", () => {
    expect(safeNextPath("https://example.com")).toBe("/account");
    expect(safeNextPath("//example.com")).toBe("/account");
    expect(safeNextPath("/\\example.com")).toBe("/account");
    expect(safeNextPath(undefined, "/cart")).toBe("/cart");
    expect(safeNextPath(["/a", "/b"])).toBe("/account");
  });
});
