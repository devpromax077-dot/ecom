import { describe, expect, it } from "vitest";
import {
  ADMIN_TARGET_STATUSES,
  canTransition,
  nextStatuses,
  ORDER_STATUSES,
  paymentStatusAfter,
  refundIsComplete,
  requiresShipment,
  restocksOn,
} from "@/lib/order-rules";
import { orderNumberSchema, refundSchema, transitionSchema } from "@/validation/admin-orders";

describe("order lifecycle", () => {
  it("follows the happy path in order", () => {
    expect(canTransition("pending", "confirmed")).toBe(true);
    expect(canTransition("confirmed", "processing")).toBe(true);
    expect(canTransition("processing", "shipped")).toBe(true);
    expect(canTransition("shipped", "delivered")).toBe(true);
  });

  it("refuses to skip steps or go backwards", () => {
    expect(canTransition("pending", "delivered")).toBe(false);
    expect(canTransition("shipped", "processing")).toBe(false);
    expect(canTransition("delivered", "pending")).toBe(false);
  });

  it("allows cancellation only before the order ships", () => {
    expect(canTransition("pending", "cancelled")).toBe(true);
    expect(canTransition("confirmed", "cancelled")).toBe(true);
    expect(canTransition("processing", "cancelled")).toBe(true);
    expect(canTransition("shipped", "cancelled")).toBe(false);
    expect(canTransition("delivered", "cancelled")).toBe(false);
  });

  it("ends cancelled and refunded orders", () => {
    expect(nextStatuses("cancelled")).toEqual([]);
    expect(nextStatuses("refunded")).toEqual([]);
  });

  it("returns are only possible after delivery or shipping", () => {
    expect(canTransition("delivered", "returned")).toBe(true);
    expect(canTransition("shipped", "returned")).toBe(true);
    expect(canTransition("pending", "returned")).toBe(false);
  });

  it("does not let a plain status change record a refund", () => {
    for (const status of ORDER_STATUSES) {
      expect(canTransition(status, "refunded")).toBe(false);
    }
    expect(ADMIN_TARGET_STATUSES).toContain("returned");
    expect(ADMIN_TARGET_STATUSES).not.toContain("refunded");
    expect(ADMIN_TARGET_STATUSES).not.toContain("pending");
  });
});

describe("transition effects", () => {
  it("needs shipment details only for shipping", () => {
    expect(requiresShipment("shipped")).toBe(true);
    expect(requiresShipment("delivered")).toBe(false);
  });

  it("restocks only on cancellation", () => {
    expect(restocksOn("cancelled")).toBe(true);
    expect(restocksOn("returned")).toBe(false);
    expect(restocksOn("shipped")).toBe(false);
  });

  it("marks cash on delivery as paid when delivered, and leaves other moves alone", () => {
    expect(paymentStatusAfter("delivered", "unpaid")).toBe("paid");
    expect(paymentStatusAfter("delivered", "paid")).toBe("paid");
    expect(paymentStatusAfter("cancelled", "unpaid")).toBe("unpaid");
    expect(paymentStatusAfter("returned", "paid")).toBe("paid");
  });

  it("completes a refund once the amounts cover the total", () => {
    expect(refundIsComplete(999, 1000)).toBe(false);
    expect(refundIsComplete(1000, 1000)).toBe(true);
    expect(refundIsComplete(1200, 1000)).toBe(true);
  });
});

describe("admin order validation", () => {
  it("requires a courier before an order can be marked shipped", () => {
    const missing = transitionSchema.safeParse({ number: "LS-000001", to: "shipped" });
    expect(missing.success).toBe(false);
    expect(missing.error?.issues[0]?.path).toEqual(["courier"]);

    const given = transitionSchema.safeParse({
      number: "LS-000001",
      to: "shipped",
      courier: "TCS",
    });
    expect(given.success).toBe(true);
  });

  it("accepts an optional note and tracking number on other moves", () => {
    const parsed = transitionSchema.parse({
      number: "ls-000001",
      to: "confirmed",
      note: "  Called the buyer  ",
    });
    expect(parsed.number).toBe("LS-000001");
    expect(parsed.note).toBe("Called the buyer");
    expect(parsed.courier).toBeNull();
    expect(parsed.trackingNumber).toBeNull();
  });

  it("rejects statuses the admin may not set directly", () => {
    expect(transitionSchema.safeParse({ number: "LS-000001", to: "refunded" }).success).toBe(false);
    expect(transitionSchema.safeParse({ number: "LS-000001", to: "pending" }).success).toBe(false);
  });

  it("validates refund amounts and reasons", () => {
    const valid = { number: "LS-000001", amount: 500, reason: "Damaged in transit" };
    expect(refundSchema.safeParse(valid).success).toBe(true);
    expect(refundSchema.safeParse({ ...valid, amount: 0 }).success).toBe(false);
    expect(refundSchema.safeParse({ ...valid, amount: 12.5 }).success).toBe(false);
    expect(refundSchema.safeParse({ ...valid, reason: "x" }).success).toBe(false);
  });

  it("checks order number format", () => {
    expect(orderNumberSchema.safeParse("ls-000123").success).toBe(true);
    expect(orderNumberSchema.safeParse("LS-12").success).toBe(false);
    expect(orderNumberSchema.safeParse("ORDER-000123").success).toBe(false);
  });
});
