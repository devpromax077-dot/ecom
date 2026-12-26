import "server-only";
import { connection } from "next/server";
import { connectDb } from "@/server/db/connect";
import { Order } from "@/server/models";
import { normalizePkPhone } from "@/lib/phone";
import { getEnv } from "@/server/env";
import { canViewOrder } from "@/lib/order-access";

/**
 * Order reads for the confirmation, account and tracking pages. Always per request: an order
 * belongs to one buyer, so nothing here is cached or shared.
 */

export type OrderView = {
  number: string;
  createdAt: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  items: {
    name: string;
    variantTitle: string | null;
    image: string | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  couponCode: string | null;
  contact: { name: string; phone: string; email: string };
  address: { city: string; line1: string; postalCode: string | null; notes: string };
  history: { status: string; at: string; note: string }[];
  shipment: { courier: string | null; trackingNumber: string | null; shippedAt: string | null };
};

type OrderLean = {
  number: string;
  userId: string | null;
  createdAt: Date;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  items: {
    name: string;
    variantTitle: string | null;
    image: string | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  coupon: { code: string | null } | null;
  contact: { name: string; phone: string; email: string };
  address: { city: string; line1: string; postalCode: string | null; notes: string };
  history: { status: string; at: Date; note: string }[];
  shipment: {
    courier: string | null;
    trackingNumber: string | null;
    shippedAt: Date | null;
  } | null;
};

function toView(order: OrderLean): OrderView {
  return {
    number: order.number,
    createdAt: order.createdAt.toISOString(),
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    items: order.items.map((item) => ({
      name: item.name,
      variantTitle: item.variantTitle ?? null,
      image: item.image ?? null,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
    })),
    subtotal: order.subtotal,
    discount: order.discount,
    shipping: order.shipping,
    total: order.total,
    couponCode: order.coupon?.code ?? null,
    contact: order.contact,
    address: {
      city: order.address.city,
      line1: order.address.line1,
      postalCode: order.address.postalCode ?? null,
      notes: order.address.notes ?? "",
    },
    history: order.history.map((entry) => ({
      status: entry.status,
      at: entry.at.toISOString(),
      note: entry.note ?? "",
    })),
    shipment: {
      courier: order.shipment?.courier ?? null,
      trackingNumber: order.shipment?.trackingNumber ?? null,
      shippedAt: order.shipment?.shippedAt ? order.shipment.shippedAt.toISOString() : null,
    },
  };
}

/** The order if the viewer is its buyer (signed in) or holds the confirmation token. */
export async function getOrderForViewer(
  number: string,
  viewer: { userId: string | null; token: string | null },
): Promise<OrderView | null> {
  await connection();
  await connectDb();
  const order = (await Order.findOne({ number }).lean()) as unknown as OrderLean | null;
  if (!order) return null;
  const allowed = canViewOrder(
    { number: order.number, userId: order.userId },
    viewer,
    getEnv().BETTER_AUTH_SECRET,
  );
  return allowed ? toView(order) : null;
}

/** Order status for a guest, matched on order number and the phone number used at checkout. */
export async function findOrderForTracking(
  number: string,
  phone: string,
): Promise<OrderView | null> {
  await connection();
  return readOrderForTracking(number, phone);
}

/** The lookup without the request guard, so it can be tested directly. */
export async function readOrderForTracking(
  number: string,
  phone: string,
): Promise<OrderView | null> {
  await connectDb();
  const normalized = normalizePkPhone(phone);
  if (!normalized) return null;
  const order = (await Order.findOne({
    number,
    "contact.phone": normalized,
  }).lean()) as unknown as OrderLean | null;
  return order ? toView(order) : null;
}

export async function listOrdersForUser(userId: string): Promise<OrderView[]> {
  await connection();
  await connectDb();
  const orders = (await Order.find({ userId })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean()) as unknown as OrderLean[];
  return orders.map(toView);
}
