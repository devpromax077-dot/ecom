import Link from "next/link";
import { StoreImage } from "@/components/store/store-image";
import { formatPKR } from "@/lib/money";
import type { OrderView } from "@/server/queries/orders";

const STATUS_LABEL: Record<string, string> = {
  pending: "Order received",
  confirmed: "Confirmed",
  processing: "Being packed",
  shipped: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
  refunded: "Refunded",
};

const dateFormat = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Karachi",
});

export function formatOrderDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export function statusLabel(status: string): string {
  return STATUS_LABEL[status] ?? status;
}

/** One order: status, timeline, items, totals and delivery details. Used by confirmation, account and tracking. */
export function OrderSummary({
  order,
  confirmation = false,
  showPhone = false,
}: {
  order: OrderView;
  confirmation?: boolean;
  showPhone?: boolean;
}) {
  return (
    <article className="space-y-10" aria-labelledby="order-heading">
      <header className="space-y-3">
        {confirmation ? (
          <p className="text-success text-sm font-semibold">Thank you. Your order is in.</p>
        ) : null}
        <h1 id="order-heading" className="text-h1">
          Order {order.number}
        </h1>
        <p className="text-muted text-sm">
          Placed {formatOrderDate(order.createdAt)} · {statusLabel(order.status)} · Cash on delivery
        </p>
        {order.shipment.trackingNumber ? (
          <p className="text-ink text-sm">
            Tracking number <span className="font-semibold">{order.shipment.trackingNumber}</span>
            {order.shipment.courier ? ` with ${order.shipment.courier}` : ""}
          </p>
        ) : null}
      </header>

      <div className="grid gap-10 lg:grid-cols-[1fr_340px] lg:gap-12">
        <div className="space-y-10">
          <section aria-labelledby="items-heading">
            <h2 id="items-heading" className="text-h3">
              Items
            </h2>
            <ul className="divide-divider mt-4 divide-y">
              {order.items.map((item, index) => (
                <li key={`${item.name}-${index}`} className="flex gap-4 py-5">
                  <div className="bg-surface rounded-control relative size-20 shrink-0 overflow-hidden">
                    {item.image ? <StoreImage src={item.image} alt="" sizes="80px" /> : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-ink font-semibold">{item.name}</p>
                    {item.variantTitle ? (
                      <p className="text-muted text-sm">{item.variantTitle}</p>
                    ) : null}
                    <p className="text-muted mt-1 text-sm tabular-nums">
                      {item.quantity} × {formatPKR(item.unitPrice)}
                    </p>
                  </div>
                  <p className="text-ink shrink-0 font-semibold tabular-nums">
                    {formatPKR(item.lineTotal)}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {order.history.length > 0 ? (
            <section aria-labelledby="timeline-heading">
              <h2 id="timeline-heading" className="text-h3">
                Progress
              </h2>
              <ol className="mt-4 space-y-4">
                {[...order.history].reverse().map((entry, index) => (
                  <li
                    key={`${entry.at}-${index}`}
                    className="border-line grid gap-0.5 border-l-2 pl-4"
                  >
                    <p className="text-ink font-semibold">{statusLabel(entry.status)}</p>
                    <p className="text-muted text-sm">{formatOrderDate(entry.at)}</p>
                    {entry.note ? <p className="text-ink text-sm">{entry.note}</p> : null}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>

        <aside className="space-y-8">
          <section
            className="rounded-card space-y-3 bg-white p-6 shadow-sm"
            aria-labelledby="totals-heading"
          >
            <h2 id="totals-heading" className="text-h3">
              Totals
            </h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="tabular-nums">{formatPKR(order.subtotal)}</dd>
              </div>
              {order.discount > 0 ? (
                <div className="flex justify-between">
                  <dt className="text-muted">
                    Discount{order.couponCode ? ` (${order.couponCode})` : ""}
                  </dt>
                  <dd className="tabular-nums">−{formatPKR(order.discount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd className="tabular-nums">
                  {order.shipping === 0 ? "Free" : formatPKR(order.shipping)}
                </dd>
              </div>
              <div className="border-divider flex justify-between border-t pt-2">
                <dt className="text-ink font-semibold">Total due on delivery</dt>
                <dd className="text-ink font-semibold tabular-nums">{formatPKR(order.total)}</dd>
              </div>
            </dl>
          </section>

          <section
            className="rounded-card space-y-2 bg-white p-6 text-sm shadow-sm"
            aria-labelledby="delivery-heading"
          >
            <h2 id="delivery-heading" className="text-h3">
              Delivery
            </h2>
            <p className="text-ink font-semibold">{order.contact.name}</p>
            <p className="text-ink">
              {order.address.line1}
              {order.address.postalCode ? `, ${order.address.postalCode}` : ""}
            </p>
            <p className="text-ink">{order.address.city}</p>
            {showPhone ? <p className="text-muted">{order.contact.phone}</p> : null}
            <p className="text-muted">{order.contact.email}</p>
            {order.address.notes ? <p className="text-muted">Note: {order.address.notes}</p> : null}
          </section>

          {confirmation ? (
            <p className="text-muted text-sm">
              Keep this page to follow your order. You can also track it with your order number and
              phone number on{" "}
              <Link href="/track-order" className="text-primary underline underline-offset-4">
                the tracking page
              </Link>
              .
            </p>
          ) : null}
        </aside>
      </div>
    </article>
  );
}
