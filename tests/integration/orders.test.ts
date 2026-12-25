import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Types } from "mongoose";
import { Counter, Coupon, Order, Product } from "@/server/models";
import { placeOrder, type PlaceOrderInput } from "@/server/services/orders";
import { OrderError } from "@/server/services/errors";
import { connectTestDb, disconnectTestDb, resetTestDb } from "./db";

const contact = { name: "Ayesha Khan", phone: "03001234567", email: "ayesha@example.com" };
const address = { city: "Lahore", line1: "House 1, Street 2" };
const now = new Date("2026-06-15T00:00:00Z");

let counter = 0;
const uniq = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;
const newKey = () => `key-${uniq()}`;

function order(
  lines: PlaceOrderInput["lines"],
  extra: Partial<PlaceOrderInput> = {},
): PlaceOrderInput {
  return {
    idempotencyKey: newKey(),
    userId: null,
    contact,
    address,
    lines,
    now,
    ...extra,
  };
}

async function makeProduct(overrides: Record<string, unknown> = {}) {
  return Product.create({
    name: "Test Product",
    slug: `product-${uniq()}`,
    regularPrice: 1000,
    stock: 10,
    status: "published",
    ...overrides,
  });
}

async function stockOf(id: Types.ObjectId) {
  return (await Product.findById(id).lean())?.stock;
}

async function expectOrderError(promise: Promise<unknown>, code: string) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(OrderError);
  expect((error as OrderError).code).toBe(code);
  return error as OrderError;
}

beforeAll(async () => {
  await connectTestDb();
});

beforeEach(async () => {
  await resetTestDb();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe("placeOrder: pricing and totals", () => {
  it("prices from the server, applies a coupon, adds shipping and decrements stock", async () => {
    const product = await makeProduct({ regularPrice: 1000, salePrice: 800, stock: 10 });
    await Coupon.create({ code: "WELCOME10", type: "percent", value: 10, active: true });

    const result = await placeOrder(
      order([{ productId: String(product._id), quantity: 2 }], { couponCode: "welcome10" }),
    );

    expect(result.subtotal).toBe(1600);
    expect(result.discount).toBe(160);
    expect(result.shipping).toBe(250);
    expect(result.total).toBe(1690);
    expect(result.number).toBe("LS-000001");
    expect(result.contact?.phone).toBe("+923001234567");
    expect(result.status).toBe("pending");
    expect(result.paymentMethod).toBe("cod");
    expect(await stockOf(product._id)).toBe(8);
    expect((await Coupon.findOne({ code: "WELCOME10" }).lean())?.usedCount).toBe(1);
  });

  it("waives shipping at the free-shipping threshold", async () => {
    const product = await makeProduct({ regularPrice: 1500, stock: 5 });
    const result = await placeOrder(order([{ productId: String(product._id), quantity: 2 }]));
    expect(result.subtotal).toBe(3000);
    expect(result.shipping).toBe(0);
    expect(result.total).toBe(3000);
  });

  it("issues sequential order numbers", async () => {
    const product = await makeProduct({ stock: 5 });
    const first = await placeOrder(order([{ productId: String(product._id), quantity: 1 }]));
    const second = await placeOrder(order([{ productId: String(product._id), quantity: 1 }]));
    expect(first.number).toBe("LS-000001");
    expect(second.number).toBe("LS-000002");
    expect((await Counter.findById("order").lean())?.seq).toBe(2);
  });
});

describe("placeOrder: all-or-nothing", () => {
  it("rolls back earlier stock decrements when a later line is out of stock", async () => {
    const plenty = await makeProduct({ stock: 5 });
    const empty = await makeProduct({ stock: 0 });
    await Coupon.create({ code: "SAVE50", type: "fixed", value: 50, active: true, usageLimit: 3 });

    await expectOrderError(
      placeOrder(
        order(
          [
            { productId: String(plenty._id), quantity: 1 },
            { productId: String(empty._id), quantity: 1 },
          ],
          { couponCode: "SAVE50" },
        ),
      ),
      "OUT_OF_STOCK",
    );

    expect(await stockOf(plenty._id)).toBe(5);
    expect(await Order.countDocuments()).toBe(0);
    expect((await Coupon.findOne({ code: "SAVE50" }).lean())?.usedCount).toBe(0);
    expect((await Counter.findById("order").lean())?.seq ?? 0).toBe(0);
  });

  it("lets exactly one of two simultaneous buyers take the last unit", async () => {
    const product = await makeProduct({ stock: 1 });

    const results = await Promise.allSettled([
      placeOrder(order([{ productId: String(product._id), quantity: 1 }])),
      placeOrder(order([{ productId: String(product._id), quantity: 1 }])),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected") as PromiseRejectedResult[];
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0].reason as OrderError).code).toBe("OUT_OF_STOCK");
    expect(await stockOf(product._id)).toBe(0);
    expect(await Order.countDocuments()).toBe(1);
  });

  it("never sells more units than exist across many simultaneous attempts", async () => {
    const product = await makeProduct({ stock: 3 });
    const attempts = Array.from({ length: 8 }, () =>
      placeOrder(order([{ productId: String(product._id), quantity: 1 }])),
    );

    const results = await Promise.allSettled(attempts);
    const sold = results.filter((r) => r.status === "fulfilled").length;

    expect(sold).toBe(3);
    expect(await stockOf(product._id)).toBe(0);
    expect(await Order.countDocuments()).toBe(3);
  });
});

describe("placeOrder: idempotency", () => {
  it("returns the same order for a repeated key and decrements stock once", async () => {
    const product = await makeProduct({ stock: 5 });
    const input = order([{ productId: String(product._id), quantity: 2 }]);

    const first = await placeOrder(input);
    const second = await placeOrder(input);

    expect(String(second._id)).toBe(String(first._id));
    expect(await stockOf(product._id)).toBe(3);
    expect(await Order.countDocuments()).toBe(1);
  });

  it("handles simultaneous retries with the same key", async () => {
    const product = await makeProduct({ stock: 5 });
    const input = order([{ productId: String(product._id), quantity: 1 }]);

    const results = await Promise.allSettled([
      placeOrder(input),
      placeOrder(input),
      placeOrder(input),
    ]);
    const ids: string[] = [];
    for (const r of results) {
      if (r.status === "fulfilled") ids.push(String(r.value._id));
    }

    expect(new Set(ids).size).toBe(1);
    expect(ids).toHaveLength(3);
    expect(await stockOf(product._id)).toBe(4);
    expect(await Order.countDocuments()).toBe(1);
  });
});

describe("placeOrder: variants", () => {
  it("decrements only the chosen variant's stock", async () => {
    const product = await makeProduct({
      variants: [
        { sku: `A50-${uniq()}`, title: "50 ml", price: 1500, stock: 3 },
        { sku: `A100-${uniq()}`, title: "100 ml", price: 2500, stock: 4 },
      ],
      stock: 0,
    });
    const [small, large] = product.variants;

    await placeOrder(
      order([{ productId: String(product._id), variantSku: small.sku, quantity: 2 }]),
    );

    const updated = await Product.findById(product._id).lean();
    const stockFor = (sku: string) =>
      updated?.variants.find((v: { sku: string }) => v.sku === sku)?.stock;
    expect(stockFor(small.sku)).toBe(1);
    expect(stockFor(large.sku)).toBe(4);
  });

  it("rejects an out-of-stock variant and an unknown SKU", async () => {
    const soldOut = `OUT-${uniq()}`;
    const product = await makeProduct({
      variants: [{ sku: soldOut, title: "Empty", price: 900, stock: 0 }],
      stock: 0,
    });

    await expectOrderError(
      placeOrder(order([{ productId: String(product._id), variantSku: soldOut, quantity: 1 }])),
      "OUT_OF_STOCK",
    );
    await expectOrderError(
      placeOrder(order([{ productId: String(product._id), variantSku: "NOPE", quantity: 1 }])),
      "INVALID_VARIANT",
    );
    await expectOrderError(
      placeOrder(order([{ productId: String(product._id), quantity: 1 }])),
      "INVALID_VARIANT",
    );
  });
});

describe("placeOrder: bundles", () => {
  it("deducts each component, not the bundle itself", async () => {
    const cleanser = await makeProduct({ name: "Cleanser", stock: 5 });
    const cream = await makeProduct({ name: "Cream", stock: 5 });
    const bundle = await makeProduct({
      name: "Starter bundle",
      regularPrice: 2500,
      stock: 0,
      bundleItems: [
        { product: cleanser._id, quantity: 2 },
        { product: cream._id, quantity: 1 },
      ],
    });

    const result = await placeOrder(order([{ productId: String(bundle._id), quantity: 1 }]));

    expect(result.subtotal).toBe(2500);
    // Below the free-shipping threshold, so the flat rate applies.
    expect(result.shipping).toBe(250);
    expect(result.total).toBe(2750);
    expect(await stockOf(cleanser._id)).toBe(3);
    expect(await stockOf(cream._id)).toBe(4);
    expect(await stockOf(bundle._id)).toBe(0);
  });

  it("rolls back component stock if any component is short", async () => {
    const cleanser = await makeProduct({ name: "Cleanser", stock: 5 });
    const cream = await makeProduct({ name: "Cream", stock: 0 });
    const bundle = await makeProduct({
      regularPrice: 2500,
      stock: 0,
      bundleItems: [
        { product: cleanser._id, quantity: 2 },
        { product: cream._id, quantity: 1 },
      ],
    });

    await expectOrderError(
      placeOrder(order([{ productId: String(bundle._id), quantity: 1 }])),
      "OUT_OF_STOCK",
    );
    expect(await stockOf(cleanser._id)).toBe(5);
  });
});

describe("placeOrder: coupons", () => {
  it("rejects unknown, expired and exhausted coupons without touching stock", async () => {
    const product = await makeProduct({ stock: 5 });
    await Coupon.create({
      code: "OLD",
      type: "percent",
      value: 5,
      active: true,
      endsAt: new Date("2026-01-01"),
    });
    await Coupon.create({
      code: "USED",
      type: "percent",
      value: 5,
      active: true,
      usageLimit: 1,
      usedCount: 1,
    });

    const lines = [{ productId: String(product._id), quantity: 1 }];
    await expectOrderError(placeOrder(order(lines, { couponCode: "MISSING" })), "COUPON_INVALID");
    await expectOrderError(placeOrder(order(lines, { couponCode: "OLD" })), "COUPON_INVALID");
    await expectOrderError(placeOrder(order(lines, { couponCode: "USED" })), "COUPON_INVALID");

    expect(await stockOf(product._id)).toBe(5);
    expect(await Order.countDocuments()).toBe(0);
  });
});

describe("placeOrder: input rules", () => {
  it("rejects an invalid phone, empty carts, bad quantities and unpublished products", async () => {
    const product = await makeProduct({ stock: 5 });
    const draft = await makeProduct({ stock: 5, status: "draft" });
    const id = String(product._id);

    await expectOrderError(
      placeOrder({
        ...order([{ productId: id, quantity: 1 }]),
        contact: { ...contact, phone: "0212345678" },
      }),
      "INVALID_PHONE",
    );
    await expectOrderError(placeOrder(order([])), "EMPTY_CART");
    await expectOrderError(placeOrder(order([{ productId: id, quantity: 0 }])), "INVALID_QUANTITY");
    await expectOrderError(
      placeOrder(order([{ productId: id, quantity: 1.5 }])),
      "INVALID_QUANTITY",
    );
    await expectOrderError(
      placeOrder(order([{ productId: String(draft._id), quantity: 1 }])),
      "PRODUCT_UNAVAILABLE",
    );

    expect(await stockOf(product._id)).toBe(5);
    expect(await Order.countDocuments()).toBe(0);
  });
});
