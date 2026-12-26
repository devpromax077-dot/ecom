import "server-only";
import { connection } from "next/server";
import { connectDb } from "@/server/db/connect";
import { Order } from "@/server/models";
import { ORDER_STATUSES, type OrderStatus, type PaymentStatus } from "@/lib/order-rules";
import { normalizePkPhone } from "@/lib/phone";

/** Admin reads for the order list and detail. Always per request, never cached. */

export const PAGE_SIZE = 25;

export type AdminOrderRow = {
  number: string;
  createdAt: string;
  customer: string;
  phone: string;
  city: string;
  total: number;
  itemCount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
};

export type AdminOrderList = {
  rows: AdminOrderRow[];
  page: number;
  pages: number;
  matching: number;
  counts: Record<OrderStatus, number> & { all: number };
};

export type AdminOrderDetail = {
  number: string;
  createdAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  userId: string | null;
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
  history: { status: string; at: string; note: string; by: string | null }[];
  shipment: { courier: string | null; trackingNumber: string | null; shippedAt: string | null };
  refunds: { amount: number; reason: string; at: string }[];
  totalRefunded: number;
};

export type AdminOrderFilter = { status?: OrderStatus; q?: string; page?: number };

type OrderListLean = {
  number: string;
  createdAt: Date;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  total: number;
  items: unknown[];
  contact: { name: string; phone: string };
  address: { city: string };
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Matches an order number, a customer name, email or phone. Phone numbers match in any local or +92 form. */
function searchClause(term: string): Record<string, unknown> | null {
  const trimmed = term.trim().slice(0, 80);
  if (!trimmed) return null;
  const pattern = new RegExp(escapeRegex(trimmed), "i");
  const clauses: Record<string, unknown>[] = [
    { number: pattern },
    { "contact.name": pattern },
    { "contact.email": pattern },
    { "contact.phone": pattern },
  ];
  const phone = normalizePkPhone(trimmed);
  if (phone) clauses.push({ "contact.phone": phone });
  return { $or: clauses };
}

export async function readAdminOrders(filter: AdminOrderFilter): Promise<AdminOrderList> {
  await connectDb();
  const search = filter.q ? searchClause(filter.q) : null;
  const query: Record<string, unknown> = { ...(search ?? {}) };
  if (filter.status) query.status = filter.status;

  const page = Math.max(1, Math.floor(filter.page ?? 1));
  const [matching, orders, grouped] = await Promise.all([
    Order.countDocuments(query),
    Order.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean() as unknown as Promise<OrderListLean[]>,
    // Counts ignore the status tab but respect the search, so the tabs show what the search finds.
    Order.aggregate<{ _id: OrderStatus; count: number }>([
      { $match: search ?? {} },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const counts = Object.fromEntries(ORDER_STATUSES.map((status) => [status, 0])) as Record<
    OrderStatus,
    number
  > & { all: number };
  let all = 0;
  for (const group of grouped) {
    counts[group._id] = group.count;
    all += group.count;
  }
  counts.all = all;

  return {
    rows: orders.map((order) => ({
      number: order.number,
      createdAt: order.createdAt.toISOString(),
      customer: order.contact.name,
      phone: order.contact.phone,
      city: order.address.city,
      total: order.total,
      itemCount: order.items.length,
      status: order.status,
      paymentStatus: order.paymentStatus,
    })),
    page,
    pages: Math.max(1, Math.ceil(matching / PAGE_SIZE)),
    matching,
    counts,
  };
}

export async function readAdminOrderDetail(number: string): Promise<AdminOrderDetail | null> {
  await connectDb();
  const order = (await Order.findOne({ number }).lean()) as unknown as
    | (Omit<
        AdminOrderDetail,
        "createdAt" | "history" | "shipment" | "refunds" | "totalRefunded" | "items"
      > & {
        createdAt: Date;
        items: AdminOrderDetail["items"];
        history: { status: string; at: Date; note: string; by?: string | null }[];
        shipment: { courier: string | null; trackingNumber: string | null; shippedAt: Date | null };
        refunds: { amount: number; reason: string; at: Date }[];
        coupon?: { code: string | null } | null;
      })
    | null;
  if (!order) return null;

  return {
    number: order.number,
    createdAt: order.createdAt.toISOString(),
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    userId: order.userId,
    items: order.items.map((item) => ({
      name: item.name,
      variantTitle: item.variantTitle,
      image: item.image,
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
    address: order.address,
    history: [...order.history].map((entry) => ({
      status: entry.status,
      at: entry.at.toISOString(),
      note: entry.note,
      by: entry.by ?? null,
    })),
    shipment: {
      courier: order.shipment?.courier ?? null,
      trackingNumber: order.shipment?.trackingNumber ?? null,
      shippedAt: order.shipment?.shippedAt ? order.shipment.shippedAt.toISOString() : null,
    },
    refunds: order.refunds.map((refund) => ({
      amount: refund.amount,
      reason: refund.reason,
      at: refund.at.toISOString(),
    })),
    totalRefunded: order.refunds.reduce((sum, refund) => sum + refund.amount, 0),
  };
}

export async function listAdminOrders(filter: AdminOrderFilter): Promise<AdminOrderList> {
  await connection();
  return readAdminOrders(filter);
}

export async function getAdminOrder(number: string): Promise<AdminOrderDetail | null> {
  await connection();
  return readAdminOrderDetail(number);
}
