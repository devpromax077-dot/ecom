"use server";

import "server-only";
import { updateTag } from "next/cache";
import { ZodError } from "zod";
import { getCurrentUser } from "@/server/auth/guards";
import { sendOrderPlaced } from "@/server/notifications/order-emails";
import { signOrderAccess } from "@/lib/order-access";
import { getEnv } from "@/server/env";
import { Cart } from "@/server/models";
import { OrderError } from "@/server/services/errors";
import { placeOrder } from "@/server/services/orders";
import { findOrderForTracking, type OrderView } from "@/server/queries/orders";
import { checkoutSchema, trackingSchema } from "@/validation/checkout";

export type CheckoutResult =
  | { ok: true; number: string; token: string }
  | { ok: false; code: string; message: string; fieldErrors: Record<string, string> };

export type TrackResult =
  | { ok: true; order: OrderView }
  | { ok: false; message: string; fieldErrors: Record<string, string> };

function fieldErrorsFrom(error: ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

function orderFailure(error: OrderError): CheckoutResult {
  const fieldErrors: Record<string, string> =
    error.code === "COUPON_INVALID"
      ? { couponCode: error.message }
      : error.code === "INVALID_PHONE"
        ? { phone: error.message }
        : {};
  return { ok: false, code: error.code, message: error.message, fieldErrors };
}

/** Places a cash-on-delivery order for a guest or a signed-in buyer. */
export async function placeOrderAction(raw: unknown): Promise<CheckoutResult> {
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      message: "Check the highlighted fields.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }
  const input = parsed.data;
  const user = await getCurrentUser();

  try {
    const order = await placeOrder({
      idempotencyKey: input.idempotencyKey,
      userId: user?.id ?? null,
      contact: { name: input.name, phone: input.phone, email: input.email },
      address: {
        city: input.city,
        line1: input.line1,
        postalCode: input.postalCode || null,
        notes: input.notes ?? "",
      },
      lines: input.lines.map((line) => ({
        productId: line.productId,
        variantSku: line.variantSku ?? null,
        quantity: line.quantity,
      })),
      couponCode: input.couponCode || null,
      expectedTotal: input.expectedTotal ?? null,
    });

    // Stock changed, so product pages must not keep showing the old counts.
    updateTag("catalog");
    if (user) await Cart.updateOne({ userId: user.id }, { $set: { items: [] } });

    const token = signOrderAccess(order.number, getEnv().BETTER_AUTH_SECRET);
    await sendOrderPlaced(
      {
        number: order.number,
        contact: { name: input.name, email: input.email },
        address: { city: input.city, line1: input.line1 },
        items: order.items,
        subtotal: order.subtotal,
        discount: order.discount,
        shipping: order.shipping,
        total: order.total,
      },
      token,
    );
    return { ok: true, number: order.number, token };
  } catch (error) {
    if (error instanceof OrderError) return orderFailure(error);
    throw error;
  }
}

/** Guest order lookup. Both "no such order" and "wrong phone" give the same answer. */
export async function trackOrderAction(raw: unknown): Promise<TrackResult> {
  const parsed = trackingSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the details and try again.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }
  const order = await findOrderForTracking(parsed.data.number, parsed.data.phone);
  if (!order) {
    return {
      ok: false,
      message:
        "We could not find an order with those details. Check the order number and phone number.",
      fieldErrors: {},
    };
  }
  return { ok: true, order };
}
