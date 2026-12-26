import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Order, Product } from "@/server/models";
import { placeOrder, type PlaceOrderInput } from "@/server/services/orders";
import { recordRefund, transitionOrder } from "@/server/services/admin-orders";
import { OrderError } from "@/server/services/errors";
import { readAdminOrderDetail, readAdminOrders } from "@/server/queries/admin-orders";
import { connectTestDb, disconnectTestDb, resetTestDb } from "./db";

const contact = { name: "Ayesha Khan", phone: "03001234567", email: "ayesha@example.com" };
const address = { city: "Karachi", line1: "House 1, Street 2" };
const now = new Date("2026-06-15T00:00:00Z");
const actor = { id: "admin-1", name: "Store owner" };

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

async function stockOf(id: unknown) {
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

describe("status changes", () => {
  it("moves an order through the lifecycle and records who did each step", async () => {
    const product = await makeProduct({ stock: 10 });
    const placed = await placeOrder(order([{ productId: String(product._id), quantity: 2 }]));

    await transitionOrder(
      placed.number,
      {
        number: placed.number,
        to: "confirmed",
        note: "Called",
        courier: null,
        trackingNumber: null,
      },
      actor,
      now,
    );
    await transitionOrder(
      placed.number,
      { number: placed.number, to: "processing", note: "", courier: null, trackingNumber: null },
      actor,
      now,
    );
    await transitionOrder(
      placed.number,
      { number: placed.number, to: "shipped", note: "", courier: "TCS", trackingNumber: "TCS-99" },
      actor,
      now,
    );

    const shipped = await Order.findOne({ number: placed.number }).lean();
    expect(shipped?.status).toBe("shipped");
    expect(shipped?.shipment?.courier).toBe("TCS");
    expect(shipped?.shipment?.trackingNumber).toBe("TCS-99");
    expect(shipped?.shipment?.shippedAt).toBeInstanceOf(Date);

    await transitionOrder(
      placed.number,
      { number: placed.number, to: "delivered", note: "", courier: null, trackingNumber: null },
      actor,
      now,
    );
    const delivered = await Order.findOne({ number: placed.number }).lean();
    expect(delivered?.status).toBe("delivered");
    expect(delivered?.paymentStatus).toBe("paid");
    expect(delivered?.history.map((entry: { status: string }) => entry.status)).toEqual([
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
    ]);
    expect(delivered?.history.at(-1)?.by).toBe("Store owner");
    expect(delivered?.history[1]?.note).toBe("Called");
    expect(await stockOf(product._id)).toBe(8);
  });

  it("refuses to ship without a courier", async () => {
    const product = await makeProduct();
    const placed = await placeOrder(order([{ productId: String(product._id), quantity: 1 }]));
    await transitionOrder(
      placed.number,
      { number: placed.number, to: "confirmed", note: "", courier: null, trackingNumber: null },
      actor,
    );
    await transitionOrder(
      placed.number,
      { number: placed.number, to: "processing", note: "", courier: null, trackingNumber: null },
      actor,
    );

    await expectOrderError(
      transitionOrder(
        placed.number,
        { number: placed.number, to: "shipped", note: "", courier: null, trackingNumber: null },
        actor,
      ),
      "SHIPMENT_REQUIRED",
    );
    expect((await Order.findOne({ number: placed.number }).lean())?.status).toBe("processing");
  });

  it("rejects a move the lifecycle does not allow, and leaves the order alone", async () => {
    const product = await makeProduct();
    const placed = await placeOrder(order([{ productId: String(product._id), quantity: 1 }]));

    await expectOrderError(
      transitionOrder(
        placed.number,
        { number: placed.number, to: "delivered", note: "", courier: null, trackingNumber: null },
        actor,
      ),
      "INVALID_TRANSITION",
    );
    expect((await Order.findOne({ number: placed.number }).lean())?.status).toBe("pending");
  });

  it("refuses a second admin acting on a status that has already moved", async () => {
    const product = await makeProduct();
    const placed = await placeOrder(order([{ productId: String(product._id), quantity: 1 }]));
    await transitionOrder(
      placed.number,
      { number: placed.number, to: "confirmed", note: "", courier: null, trackingNumber: null },
      actor,
    );

    await expectOrderError(
      transitionOrder(
        placed.number,
        { number: placed.number, to: "confirmed", note: "", courier: null, trackingNumber: null },
        actor,
      ),
      "INVALID_TRANSITION",
    );
  });

  it("reports an unknown order number", async () => {
    await expectOrderError(
      transitionOrder(
        "LS-999999",
        { number: "LS-999999", to: "confirmed", note: "", courier: null, trackingNumber: null },
        actor,
      ),
      "ORDER_NOT_FOUND",
    );
  });
});

describe("cancellation restocks", () => {
  it("puts back the stock and the sold count of a plain product", async () => {
    const product = await makeProduct({ stock: 10 });
    const placed = await placeOrder(order([{ productId: String(product._id), quantity: 3 }]));
    expect(await stockOf(product._id)).toBe(7);

    await transitionOrder(
      placed.number,
      {
        number: placed.number,
        to: "cancelled",
        note: "Buyer asked",
        courier: null,
        trackingNumber: null,
      },
      actor,
    );

    const updated = await Product.findById(product._id).lean();
    expect(updated?.stock).toBe(10);
    expect(updated?.soldCount).toBe(0);
    expect((await Order.findOne({ number: placed.number }).lean())?.status).toBe("cancelled");
  });

  it("puts back the stock of the chosen variant only", async () => {
    const product = await makeProduct({
      variants: [
        { sku: `A50-${uniq()}`, title: "50 ml", price: 1500, stock: 3 },
        { sku: `A100-${uniq()}`, title: "100 ml", price: 2500, stock: 4 },
      ],
      stock: 0,
    });
    const [small, large] = product.variants;
    const placed = await placeOrder(
      order([{ productId: String(product._id), variantSku: small.sku, quantity: 2 }]),
    );

    await transitionOrder(
      placed.number,
      { number: placed.number, to: "cancelled", note: "", courier: null, trackingNumber: null },
      actor,
    );

    const updated = await Product.findById(product._id).lean();
    const stockFor = (sku: string) =>
      updated?.variants.find((v: { sku: string }) => v.sku === sku)?.stock;
    expect(stockFor(small.sku)).toBe(3);
    expect(stockFor(large.sku)).toBe(4);
  });

  it("puts back the component stock a bundle took", async () => {
    const component = await makeProduct({ stock: 5, name: "Cleanser" });
    const bundle = await makeProduct({
      name: "Starter bundle",
      stock: 0,
      bundleItems: [{ product: component._id, quantity: 2 }],
    });
    const placed = await placeOrder(order([{ productId: String(bundle._id), quantity: 2 }]));
    expect(await stockOf(component._id)).toBe(1);

    await transitionOrder(
      placed.number,
      { number: placed.number, to: "cancelled", note: "", courier: null, trackingNumber: null },
      actor,
    );

    expect(await stockOf(component._id)).toBe(5);
    expect(await stockOf(bundle._id)).toBe(0);
  });

  it("rebuilds the stock to put back for an order placed before deductions were stored", async () => {
    const product = await makeProduct({ stock: 8 });
    const legacy = await Order.create({
      number: `LS-${String(900000 + Math.floor(Math.random() * 90000)).padStart(6, "0")}`,
      userId: null,
      contact,
      address,
      items: [
        {
          product: product._id,
          variantSku: null,
          name: product.name,
          variantTitle: null,
          image: null,
          unitPrice: 1000,
          quantity: 2,
          lineTotal: 2000,
        },
      ],
      subtotal: 2000,
      discount: 0,
      shipping: 250,
      total: 2250,
      paymentMethod: "cod",
      paymentStatus: "unpaid",
      status: "pending",
      history: [{ status: "pending", at: now, note: "Order placed" }],
    });

    await transitionOrder(
      legacy.number,
      { number: legacy.number, to: "cancelled", note: "", courier: null, trackingNumber: null },
      actor,
    );

    expect(await stockOf(product._id)).toBe(10);
  });

  it("refuses to cancel an order that has already shipped, and keeps the stock as it was", async () => {
    const product = await makeProduct({ stock: 10 });
    const placed = await placeOrder(order([{ productId: String(product._id), quantity: 2 }]));
    await transitionOrder(
      placed.number,
      { number: placed.number, to: "confirmed", note: "", courier: null, trackingNumber: null },
      actor,
    );
    await transitionOrder(
      placed.number,
      { number: placed.number, to: "processing", note: "", courier: null, trackingNumber: null },
      actor,
    );
    await transitionOrder(
      placed.number,
      { number: placed.number, to: "shipped", note: "", courier: "TCS", trackingNumber: null },
      actor,
    );

    await expectOrderError(
      transitionOrder(
        placed.number,
        { number: placed.number, to: "cancelled", note: "", courier: null, trackingNumber: null },
        actor,
      ),
      "INVALID_TRANSITION",
    );
    expect(await stockOf(product._id)).toBe(8);
  });
});

describe("refunds", () => {
  async function returnedOrder(total: number) {
    const product = await makeProduct({ stock: 10, regularPrice: total - 250 });
    const placed = await placeOrder(order([{ productId: String(product._id), quantity: 1 }]));
    await transitionOrder(
      placed.number,
      { number: placed.number, to: "confirmed", note: "", courier: null, trackingNumber: null },
      actor,
    );
    await transitionOrder(
      placed.number,
      { number: placed.number, to: "processing", note: "", courier: null, trackingNumber: null },
      actor,
    );
    await transitionOrder(
      placed.number,
      { number: placed.number, to: "shipped", note: "", courier: "TCS", trackingNumber: null },
      actor,
    );
    await transitionOrder(
      placed.number,
      { number: placed.number, to: "delivered", note: "", courier: null, trackingNumber: null },
      actor,
    );
    await Order.updateOne({ number: placed.number }, { $set: { status: "returned" } });
    return placed;
  }

  it("records a partial refund and keeps the order returned until it is complete", async () => {
    const placed = await returnedOrder(1250);

    const partial = await recordRefund(
      placed.number,
      { number: placed.number, amount: 500, reason: "Damaged" },
      actor,
      now,
    );
    expect(partial).toEqual({ status: "returned", totalRefunded: 500 });

    const rest = await recordRefund(
      placed.number,
      { number: placed.number, amount: 750, reason: "Balance" },
      actor,
      now,
    );
    expect(rest).toEqual({ status: "refunded", totalRefunded: 1250 });

    const stored = await Order.findOne({ number: placed.number }).lean();
    expect(stored?.status).toBe("refunded");
    expect(stored?.paymentStatus).toBe("refunded");
    expect(stored?.refunds).toHaveLength(2);
  });

  it("refuses a refund above the order total", async () => {
    const placed = await returnedOrder(1250);
    const error = await expectOrderError(
      recordRefund(
        placed.number,
        { number: placed.number, amount: 1300, reason: "Too much" },
        actor,
        now,
      ),
      "REFUND_INVALID",
    );
    expect(error.details).toMatchObject({ total: 1250 });
    expect((await Order.findOne({ number: placed.number }).lean())?.refunds).toHaveLength(0);
  });

  it("refuses a refund on an order that is not returned", async () => {
    const product = await makeProduct();
    const placed = await placeOrder(order([{ productId: String(product._id), quantity: 1 }]));
    await expectOrderError(
      recordRefund(
        placed.number,
        { number: placed.number, amount: 100, reason: "Early" },
        actor,
        now,
      ),
      "INVALID_TRANSITION",
    );
  });
});

describe("admin order reads", () => {
  it("lists orders filtered by status and searched by name or phone, with counts", async () => {
    const product = await makeProduct({ stock: 50 });
    const first = await placeOrder(order([{ productId: String(product._id), quantity: 1 }]));
    await placeOrder(
      order([{ productId: String(product._id), quantity: 1 }], {
        contact: { name: "Sara Ali", phone: "03111234567", email: "sara@example.com" },
      }),
    );
    await transitionOrder(
      first.number,
      { number: first.number, to: "confirmed", note: "", courier: null, trackingNumber: null },
      actor,
    );

    const all = await readAdminOrders({});
    expect(all.matching).toBe(2);
    expect(all.counts.all).toBe(2);
    expect(all.counts.pending).toBe(1);
    expect(all.counts.confirmed).toBe(1);

    const confirmed = await readAdminOrders({ status: "confirmed" });
    expect(confirmed.rows.map((row) => row.number)).toEqual([first.number]);

    const byName = await readAdminOrders({ q: "sara" });
    expect(byName.rows).toHaveLength(1);
    expect(byName.rows[0]?.customer).toBe("Sara Ali");

    const byPhone = await readAdminOrders({ q: "0311 123 4567" });
    expect(byPhone.rows).toHaveLength(1);

    const byNumber = await readAdminOrders({ q: first.number.toLowerCase() });
    expect(byNumber.rows.map((row) => row.number)).toEqual([first.number]);
  });

  it("returns the full order detail with the timeline, shipment and refunds", async () => {
    const product = await makeProduct({ stock: 10 });
    const placed = await placeOrder(order([{ productId: String(product._id), quantity: 2 }]));
    await transitionOrder(
      placed.number,
      {
        number: placed.number,
        to: "confirmed",
        note: "Called",
        courier: null,
        trackingNumber: null,
      },
      actor,
    );

    const detail = await readAdminOrderDetail(placed.number);
    expect(detail?.number).toBe(placed.number);
    expect(detail?.items[0]).toMatchObject({ quantity: 2, lineTotal: 2000 });
    expect(detail?.history.map((entry: { status: string }) => entry.status)).toEqual([
      "pending",
      "confirmed",
    ]);
    expect(detail?.history[1]).toMatchObject({ note: "Called", by: "Store owner" });
    expect(detail?.totalRefunded).toBe(0);
    expect(await readAdminOrderDetail("LS-999999")).toBeNull();
  });
});
