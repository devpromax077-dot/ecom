import "server-only";
import { Types, type ClientSession } from "mongoose";
import {
  canTransition,
  paymentStatusAfter,
  refundIsComplete,
  requiresShipment,
  restocksOn,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/order-rules";
import { connectionForTransactions } from "@/server/db/session";
import { AuditLog, Order, Product } from "@/server/models";
import type { RefundInput, TransitionInput } from "@/validation/admin-orders";
import { OrderError } from "./errors";

/** Who made the change. The name is shown on the order timeline. */
export type Actor = { id: string; name: string };

type Deduction = { product: Types.ObjectId; variantSku: string | null; quantity: number };

type OrderForAdmin = {
  _id: Types.ObjectId;
  number: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  total: number;
  refunds: { amount: number }[];
  items: {
    product: Types.ObjectId;
    variantSku: string | null;
    quantity: number;
    deductions?: Deduction[];
  }[];
};

/**
 * Runs a status change in one transaction. The update is conditional on the status we read,
 * so two admins acting on the same order cannot both succeed.
 */
export async function transitionOrder(
  number: string,
  input: TransitionInput,
  actor: Actor,
  now: Date = new Date(),
): Promise<{ status: OrderStatus }> {
  const connection = await connectionForTransactions();
  const session = await connection.startSession();
  try {
    let moved: OrderStatus | undefined;

    await session.withTransaction(async () => {
      const order = (await Order.findOne({ number })
        .session(session)
        .lean()) as unknown as OrderForAdmin | null;
      if (!order) throw new OrderError("ORDER_NOT_FOUND", "No order has that number.");

      const from = order.status;
      if (!canTransition(from, input.to)) {
        throw new OrderError(
          "INVALID_TRANSITION",
          `An order cannot move from ${from} to ${input.to}.`,
          { from, to: input.to },
        );
      }
      if (requiresShipment(input.to) && !input.courier) {
        throw new OrderError(
          "SHIPMENT_REQUIRED",
          "Enter the courier company before marking the order shipped.",
        );
      }

      const set: Record<string, unknown> = {
        status: input.to,
        paymentStatus: paymentStatusAfter(input.to, order.paymentStatus),
      };
      if (input.to === "shipped") {
        set.shipment = {
          courier: input.courier,
          trackingNumber: input.trackingNumber,
          shippedAt: now,
        };
      }

      const update = await Order.updateOne(
        { _id: order._id, status: from },
        {
          $set: set,
          $push: {
            history: { status: input.to, at: now, note: input.note, by: actor.name },
          },
        },
        { session },
      );
      if (update.matchedCount === 0) {
        throw new OrderError(
          "CONFLICT",
          "This order was just changed by someone else. Reload it and try again.",
        );
      }

      if (restocksOn(input.to)) await restockOrder(order, session);

      await AuditLog.create(
        [
          {
            actorId: actor.id,
            action: "order.status",
            target: number,
            meta: { from, to: input.to },
          },
        ],
        { session },
      );
      moved = input.to;
    });

    if (!moved) throw new Error("Order transaction finished without a status change.");
    return { status: moved };
  } finally {
    await session.endSession();
  }
}

/**
 * Records a refund against a returned order. Partial refunds accumulate; the order moves to
 * refunded once the amounts cover the total.
 */
export async function recordRefund(
  number: string,
  input: RefundInput,
  actor: Actor,
  now: Date = new Date(),
): Promise<{ status: OrderStatus; totalRefunded: number }> {
  const connection = await connectionForTransactions();
  const session = await connection.startSession();
  try {
    let result: { status: OrderStatus; totalRefunded: number } | undefined;

    await session.withTransaction(async () => {
      const order = (await Order.findOne({ number })
        .session(session)
        .lean()) as unknown as OrderForAdmin | null;
      if (!order) throw new OrderError("ORDER_NOT_FOUND", "No order has that number.");
      if (order.status !== "returned") {
        throw new OrderError(
          "INVALID_TRANSITION",
          "A refund can be recorded only for a returned order.",
          { from: order.status },
        );
      }

      const alreadyRefunded = order.refunds.reduce((sum, refund) => sum + refund.amount, 0);
      const totalRefunded = alreadyRefunded + input.amount;
      if (totalRefunded > order.total) {
        throw new OrderError(
          "REFUND_INVALID",
          `That refund would take the total refunded above the order total of Rs ${order.total}.`,
          { total: order.total, alreadyRefunded },
        );
      }

      const complete = refundIsComplete(totalRefunded, order.total);
      const set: Record<string, unknown> = complete
        ? { status: "refunded", paymentStatus: "refunded" }
        : {};
      const update = await Order.updateOne(
        { _id: order._id, status: "returned" },
        {
          ...(Object.keys(set).length > 0 ? { $set: set } : {}),
          $push: {
            refunds: { amount: input.amount, reason: input.reason, at: now },
            history: {
              status: complete ? "refunded" : "returned",
              at: now,
              note: `Refunded Rs ${input.amount}: ${input.reason}`,
              by: actor.name,
            },
          },
        },
        { session },
      );
      if (update.matchedCount === 0) {
        throw new OrderError(
          "CONFLICT",
          "This order was just changed by someone else. Reload it and try again.",
        );
      }

      await AuditLog.create(
        [
          {
            actorId: actor.id,
            action: "order.refund",
            target: number,
            meta: { amount: input.amount },
          },
        ],
        { session },
      );
      result = { status: complete ? "refunded" : "returned", totalRefunded };
    });

    if (!result) throw new Error("Refund transaction finished without a result.");
    return result;
  } finally {
    await session.endSession();
  }
}

/** Puts back the stock an order took, and takes its units out of the sold count. */
async function restockOrder(order: OrderForAdmin, session: ClientSession): Promise<void> {
  for (const item of order.items) {
    const deductions =
      item.deductions && item.deductions.length > 0
        ? item.deductions
        : await deductionsFromCatalog(item, session);
    for (const deduction of deductions) {
      await restoreStock(deduction, session);
    }
    await Product.updateOne(
      { _id: item.product },
      { $inc: { soldCount: -item.quantity } },
      { session },
    );
  }
}

/**
 * Orders placed before deductions were stored: rebuild them from the product as it is now.
 * Bundles take stock from their components, so the components are restored.
 */
async function deductionsFromCatalog(
  item: OrderForAdmin["items"][number],
  session: ClientSession,
): Promise<Deduction[]> {
  const product = (await Product.findById(item.product).session(session).lean()) as unknown as {
    bundleItems?: { product: Types.ObjectId; variantSku?: string | null; quantity: number }[];
  } | null;
  const bundle = product?.bundleItems ?? [];
  if (bundle.length > 0) {
    return bundle.map((component) => ({
      product: component.product,
      variantSku: component.variantSku ?? null,
      quantity: component.quantity * item.quantity,
    }));
  }
  return [{ product: item.product, variantSku: item.variantSku ?? null, quantity: item.quantity }];
}

async function restoreStock(deduction: Deduction, session: ClientSession): Promise<void> {
  const result = deduction.variantSku
    ? await Product.updateOne(
        { _id: deduction.product, "variants.sku": deduction.variantSku },
        { $inc: { "variants.$.stock": deduction.quantity } },
        { session },
      )
    : await Product.updateOne(
        { _id: deduction.product },
        { $inc: { stock: deduction.quantity } },
        { session },
      );
  if (result.matchedCount === 0) {
    throw new OrderError(
      "CONFLICT",
      "A product in this order no longer exists, so its stock cannot be restored.",
      { productId: String(deduction.product) },
    );
  }
}
