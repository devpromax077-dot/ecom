import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Coupon, Order, Product, ShippingSettings } from "@/server/models";
import { placeOrder, type PlaceOrderInput } from "@/server/services/orders";
import { priceCart } from "@/server/services/cart";
import { OrderError } from "@/server/services/errors";
import { readOrderForTracking as findOrderForTracking } from "@/server/queries/orders";
import { connectTestDb, disconnectTestDb, resetTestDb } from "./db";

const contact = { name: "Ayesha Khan", phone: "03001234567", email: "ayesha@example.com" };
const now = new Date("2026-06-15T00:00:00Z");

let counter = 0;
const uniq = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

function order(
  lines: PlaceOrderInput["lines"],
  extra: Partial<PlaceOrderInput> = {},
): PlaceOrderInput {
  return {
    idempotencyKey: `key-${uniq()}`,
    userId: null,
    contact,
    address: { city: "Lahore", line1: "House 1, Street 2" },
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
  await ShippingSettings.create({
    key: "default",
    flatRate: 250,
    freeThreshold: 3000,
    cityOverrides: [{ city: "Lahore", flatRate: 150 }],
  });
});

afterAll(async () => {
  await disconnectTestDb();
});

describe("cart pricing matches the order", () => {
  it("prices a cart with the same coupon and city rate that the order uses", async () => {
    await Coupon.create({ code: "WELCOME10", type: "percent", value: 10, active: true });
    const product = await makeProduct();
    const lines = [{ productId: String(product._id), variantSku: null, quantity: 2 }];

    const preview = await priceCart({ lines, couponCode: "WELCOME10", city: "Lahore", now });
    const placed = await placeOrder(
      order(lines, {
        couponCode: "WELCOME10",
        address: { city: "Lahore", line1: "House 1, Street 2" },
      }),
    );

    expect(preview.subtotal).toBe(2000);
    expect(preview.discount).toBe(200);
    expect(preview.shipping).toBe(150);
    expect(preview.total).toBe(1950);
    expect(placed.total).toBe(preview.total);
    expect(placed.shipping).toBe(preview.shipping);
  });

  it("uses the default rate for a city without an override", async () => {
    const product = await makeProduct();
    const lines = [{ productId: String(product._id), variantSku: null, quantity: 2 }];

    const preview = await priceCart({ lines, city: "Karachi", now });
    expect(preview.shipping).toBe(250);
    expect(preview.total).toBe(2250);
  });

  it("waives delivery once the subtotal reaches the threshold", async () => {
    const product = await makeProduct();
    const lines = [{ productId: String(product._id), variantSku: null, quantity: 3 }];

    const preview = await priceCart({ lines, city: "Lahore", now });
    expect(preview.subtotal).toBe(3000);
    expect(preview.shipping).toBe(0);
    expect(preview.amountToFreeShipping).toBeNull();
  });
});

describe("cart problems", () => {
  it("reports out-of-stock lines and leaves them out of the subtotal", async () => {
    const product = await makeProduct({ stock: 2 });
    const pricing = await priceCart({
      lines: [{ productId: String(product._id), variantSku: null, quantity: 5 }],
      now,
    });

    expect(pricing.lines[0].problem).toBe("out_of_stock");
    expect(pricing.subtotal).toBe(0);
    expect(pricing.canCheckout).toBe(false);
  });

  it("reports unpublished products as unavailable", async () => {
    const product = await makeProduct({ status: "draft" });
    const pricing = await priceCart({
      lines: [{ productId: String(product._id), variantSku: null, quantity: 1 }],
      now,
    });

    expect(pricing.lines[0].problem).toBe("unavailable");
    expect(pricing.canCheckout).toBe(false);
  });

  it("reports an option that the product does not have", async () => {
    const product = await makeProduct({
      variants: [{ sku: `SKU-${uniq()}`, title: "30 ml", price: 1200, stock: 5 }],
      stock: 0,
    });
    const pricing = await priceCart({
      lines: [{ productId: String(product._id), variantSku: "NOT-A-SKU", quantity: 1 }],
      now,
    });

    expect(pricing.lines[0].problem).toBe("invalid_option");
    expect(pricing.canCheckout).toBe(false);
  });
});

describe("order totals and stock", () => {
  it("counts each unit sold exactly once", async () => {
    const product = await makeProduct({ stock: 10 });
    await placeOrder(order([{ productId: String(product._id), quantity: 3 }]));

    const updated = await Product.findById(product._id).lean();
    expect(updated?.stock).toBe(7);
    expect(updated?.soldCount).toBe(3);
  });

  it("refuses an order whose total changed since the buyer saw it, and writes nothing", async () => {
    const product = await makeProduct({ stock: 10 });
    const key = `key-${uniq()}`;

    const error = await expectOrderError(
      placeOrder(
        order([{ productId: String(product._id), quantity: 2 }], {
          idempotencyKey: key,
          expectedTotal: 1,
        }),
      ),
      "PRICE_CHANGED",
    );
    expect(error.details).toMatchObject({ total: 2150 });

    const updated = await Product.findById(product._id).lean();
    expect(updated?.stock).toBe(10);
    expect(updated?.soldCount ?? 0).toBe(0);
    expect(await Order.countDocuments({ idempotencyKey: key })).toBe(0);
  });

  it("accepts the order when the total matches what the buyer saw", async () => {
    const product = await makeProduct({ stock: 10 });
    const placed = await placeOrder(
      order([{ productId: String(product._id), quantity: 2 }], {
        expectedTotal: 2250,
        address: { city: "Karachi", line1: "House 1, Street 2" },
      }),
    );
    expect(placed.total).toBe(2250);
  });
});

describe("order lookup", () => {
  it("finds a guest order only with the phone number used at checkout", async () => {
    const product = await makeProduct();
    const placed = await placeOrder(order([{ productId: String(product._id), quantity: 1 }]));

    const found = await findOrderForTracking(placed.number, "03001234567");
    expect(found?.number).toBe(placed.number);
    expect(found?.contact.phone).toBe("+923001234567");

    expect(await findOrderForTracking(placed.number, "03009999999")).toBeNull();
    expect(await findOrderForTracking("LS-999999", "03001234567")).toBeNull();
  });

  it("does not match the phone number on another order", async () => {
    const product = await makeProduct();
    await placeOrder(order([{ productId: String(product._id), quantity: 1 }]));
    const second = await placeOrder(
      order([{ productId: String(product._id), quantity: 1 }], {
        contact: { name: "Sara", phone: "03111234567", email: "sara@example.com" },
      }),
    );

    expect(await findOrderForTracking(second.number, "03001234567")).toBeNull();
    expect(await findOrderForTracking(second.number, "03111234567")).not.toBeNull();
  });
});
