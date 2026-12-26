/**
 * Order lifecycle rules. Pure, so the admin screens and the server share one definition.
 *
 *   pending → confirmed → processing → shipped → delivered → returned → refunded
 *                    ↘ cancelled (before shipping; stock is put back)
 *
 * A refund is recorded as its own step on a returned order, because it carries an amount.
 */

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
  "refunded",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ["unpaid", "paid", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
  refunded: "Refunded",
};

/** Statuses an admin can move an order to with a plain button. Refunds have their own step. */
export const ADMIN_TARGET_STATUSES = [
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "returned",
  "cancelled",
] as const;
export type AdminTargetStatus = (typeof ADMIN_TARGET_STATUSES)[number];

const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
  refunded: [],
};

export function nextStatuses(status: OrderStatus): readonly OrderStatus[] {
  return TRANSITIONS[status];
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Marking an order shipped needs the courier, so the buyer can be given a way to follow it. */
export function requiresShipment(to: OrderStatus): boolean {
  return to === "shipped";
}

/** Cancelling puts the stock back. Orders are cancellable only before they ship. */
export function restocksOn(to: OrderStatus): boolean {
  return to === "cancelled";
}

/** Cash on delivery is paid when the courier delivers. */
export function paymentStatusAfter(to: OrderStatus, current: PaymentStatus): PaymentStatus {
  return to === "delivered" && current === "unpaid" ? "paid" : current;
}

/** Refunds are complete once the recorded amounts cover the order total. */
export function refundIsComplete(totalRefunded: number, orderTotal: number): boolean {
  return totalRefunded >= orderTotal;
}
