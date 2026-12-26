import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions } from "@/components/admin/order-actions";
import { OrderStatusPill, paymentLabel } from "@/components/admin/order-status-pill";
import { Button } from "@/components/ui/button";
import { formatPKR } from "@/lib/money";
import { ORDER_STATUS_LABEL } from "@/lib/order-rules";
import { getAdminOrder } from "@/server/queries/admin-orders";

export const instant = false;

export const metadata: Metadata = { title: "Order", robots: { index: false, follow: false } };

const dateFormat = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Karachi",
});

export default async function AdminOrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const order = await getAdminOrder(decodeURIComponent(number).toUpperCase());
  if (!order) notFound();

  return (
    <div className="grid min-w-0 gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid gap-2">
          <Link
            href="/admin/orders"
            className="text-primary text-sm font-semibold underline underline-offset-4"
          >
            All orders
          </Link>
          <h1 className="text-ink font-display text-3xl">Order {order.number}</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <OrderStatusPill status={order.status} />
            <span className="text-muted">
              Placed {dateFormat.format(new Date(order.createdAt))}
            </span>
            <span className="text-muted">{paymentLabel(order.paymentStatus)}</span>
          </div>
        </div>
        <Button variant="secondary" href={`/admin/orders/${order.number}/invoice`}>
          Invoice
        </Button>
      </div>

      <div className="grid min-w-0 gap-8 lg:grid-cols-[1fr_360px]">
        <div className="grid min-w-0 gap-8">
          <section
            aria-labelledby="actions-heading"
            className="border-line rounded-card grid gap-5 border bg-white p-6"
          >
            <h2 id="actions-heading" className="text-ink font-display text-xl">
              Next step
            </h2>
            <OrderActions
              number={order.number}
              status={order.status}
              total={order.total}
              totalRefunded={order.totalRefunded}
            />
          </section>

          <section
            aria-labelledby="items-heading"
            className="border-line rounded-card border bg-white p-6"
          >
            <h2 id="items-heading" className="text-ink font-display text-xl">
              Items
            </h2>
            <ul className="divide-divider mt-4 divide-y">
              {order.items.map((item, index) => (
                <li
                  key={`${item.name}-${index}`}
                  className="flex justify-between gap-4 py-3 text-sm"
                >
                  <span className="text-ink">
                    {item.name}
                    {item.variantTitle ? (
                      <span className="text-muted"> · {item.variantTitle}</span>
                    ) : null}
                    <span className="text-muted"> × {item.quantity}</span>
                  </span>
                  <span className="text-ink shrink-0 tabular-nums">
                    {formatPKR(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="timeline-heading"
            className="border-line rounded-card border bg-white p-6"
          >
            <h2 id="timeline-heading" className="text-ink font-display text-xl">
              Timeline
            </h2>
            <ol className="mt-4 grid gap-4">
              {[...order.history].reverse().map((entry, index) => (
                <li
                  key={`${entry.at}-${index}`}
                  className="border-line grid gap-0.5 border-l-2 pl-4 text-sm"
                >
                  <p className="text-ink font-semibold">
                    {ORDER_STATUS_LABEL[entry.status as keyof typeof ORDER_STATUS_LABEL] ??
                      entry.status}
                  </p>
                  <p className="text-muted">
                    {dateFormat.format(new Date(entry.at))}
                    {entry.by ? ` · by ${entry.by}` : ""}
                  </p>
                  {entry.note ? <p className="text-ink">{entry.note}</p> : null}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="grid min-w-0 content-start gap-6">
          <section
            aria-labelledby="customer-heading"
            className="border-line rounded-card grid gap-2 border bg-white p-6 text-sm"
          >
            <h2 id="customer-heading" className="text-ink font-display text-xl">
              Customer
            </h2>
            <p className="text-ink font-semibold">{order.contact.name}</p>
            <p className="text-ink">{order.contact.phone}</p>
            <p className="text-ink break-all">{order.contact.email}</p>
            <p className="text-muted">{order.userId ? "Signed-in account" : "Guest checkout"}</p>
          </section>

          <section
            aria-labelledby="delivery-heading"
            className="border-line rounded-card grid gap-1 border bg-white p-6 text-sm"
          >
            <h2 id="delivery-heading" className="text-ink font-display text-xl">
              Deliver to
            </h2>
            <p className="text-ink">{order.address.line1}</p>
            <p className="text-ink">
              {order.address.city}
              {order.address.postalCode ? `, ${order.address.postalCode}` : ""}
            </p>
            {order.address.notes ? <p className="text-muted">Note: {order.address.notes}</p> : null}
          </section>

          <section
            aria-labelledby="totals-heading"
            className="border-line rounded-card grid gap-2 border bg-white p-6 text-sm"
          >
            <h2 id="totals-heading" className="text-ink font-display text-xl">
              Totals
            </h2>
            <div className="flex justify-between">
              <span className="text-muted">Subtotal</span>
              <span className="tabular-nums">{formatPKR(order.subtotal)}</span>
            </div>
            {order.discount > 0 ? (
              <div className="flex justify-between">
                <span className="text-muted">
                  Discount{order.couponCode ? ` (${order.couponCode})` : ""}
                </span>
                <span className="tabular-nums">−{formatPKR(order.discount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span className="text-muted">Delivery</span>
              <span className="tabular-nums">
                {order.shipping === 0 ? "Free" : formatPKR(order.shipping)}
              </span>
            </div>
            <div className="border-divider flex justify-between border-t pt-2 font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatPKR(order.total)}</span>
            </div>
            {order.refunds.length > 0 ? (
              <div className="text-muted flex justify-between">
                <span>Refunded so far</span>
                <span className="tabular-nums">{formatPKR(order.totalRefunded)}</span>
              </div>
            ) : null}
          </section>

          {order.shipment.courier ? (
            <section
              aria-labelledby="shipment-heading"
              className="border-line rounded-card grid gap-1 border bg-white p-6 text-sm"
            >
              <h2 id="shipment-heading" className="text-ink font-display text-xl">
                Shipment
              </h2>
              <p className="text-ink">{order.shipment.courier}</p>
              {order.shipment.trackingNumber ? (
                <p className="text-ink">Tracking {order.shipment.trackingNumber}</p>
              ) : null}
              {order.shipment.shippedAt ? (
                <p className="text-muted">
                  Shipped {dateFormat.format(new Date(order.shipment.shippedAt))}
                </p>
              ) : null}
            </section>
          ) : null}

          {order.refunds.length > 0 ? (
            <section
              aria-labelledby="refunds-heading"
              className="border-line rounded-card grid gap-2 border bg-white p-6 text-sm"
            >
              <h2 id="refunds-heading" className="text-ink font-display text-xl">
                Refunds
              </h2>
              {order.refunds.map((refund, index) => (
                <p key={`${refund.at}-${index}`} className="text-ink">
                  {formatPKR(refund.amount)} · {refund.reason}
                  <span className="text-muted"> · {dateFormat.format(new Date(refund.at))}</span>
                </p>
              ))}
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
