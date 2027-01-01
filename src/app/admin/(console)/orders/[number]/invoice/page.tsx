import type { Metadata } from "next";
import { site } from "@/content/site";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/admin/print-button";
import { formatPKR } from "@/lib/money";
import { getAdminOrder } from "@/server/queries/admin-orders";

export const instant = false;

export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false } };

const dateFormat = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "long",
  timeZone: "Asia/Karachi",
});

/** A printable invoice. The admin chrome is hidden when printing. */
export default async function InvoicePage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const order = await getAdminOrder(decodeURIComponent(number).toUpperCase());
  if (!order) notFound();

  return (
    <article className="text-ink mx-auto grid max-w-3xl gap-8 bg-white p-8 print:max-w-none print:p-0 print:shadow-none">
      <div className="flex justify-end print:hidden">
        <PrintButton />
      </div>

      <header className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="font-display text-primary text-2xl">{site.name}</p>
          <p className="text-muted text-sm">Cash on delivery order</p>
        </div>
        <div className="text-right text-sm">
          <p className="font-semibold">Invoice {order.number}</p>
          <p className="text-muted">Placed {dateFormat.format(new Date(order.createdAt))}</p>
        </div>
      </header>

      <section className="grid gap-1 text-sm">
        <p className="text-muted">Bill to</p>
        <p className="font-semibold">{order.contact.name}</p>
        <p>{order.contact.phone}</p>
        <p>{order.contact.email}</p>
        <p>
          {order.address.line1}, {order.address.city}
          {order.address.postalCode ? ` ${order.address.postalCode}` : ""}
        </p>
      </section>

      <table className="w-full text-sm">
        <thead className="border-divider text-muted border-b text-left">
          <tr>
            <th scope="col" className="py-2 font-semibold">
              Item
            </th>
            <th scope="col" className="py-2 text-right font-semibold">
              Qty
            </th>
            <th scope="col" className="py-2 text-right font-semibold">
              Price
            </th>
            <th scope="col" className="py-2 text-right font-semibold">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, index) => (
            <tr key={`${item.name}-${index}`} className="border-divider border-b">
              <td className="py-2">
                {item.name}
                {item.variantTitle ? (
                  <span className="text-muted"> · {item.variantTitle}</span>
                ) : null}
              </td>
              <td className="py-2 text-right tabular-nums">{item.quantity}</td>
              <td className="py-2 text-right tabular-nums">{formatPKR(item.unitPrice)}</td>
              <td className="py-2 text-right tabular-nums">{formatPKR(item.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="ms-auto grid w-full max-w-xs gap-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">Subtotal</dt>
          <dd className="tabular-nums">{formatPKR(order.subtotal)}</dd>
        </div>
        {order.discount > 0 ? (
          <div className="flex justify-between">
            <dt className="text-muted">Discount</dt>
            <dd className="tabular-nums">−{formatPKR(order.discount)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between">
          <dt className="text-muted">Delivery</dt>
          <dd className="tabular-nums">
            {order.shipping === 0 ? "Free" : formatPKR(order.shipping)}
          </dd>
        </div>
        <div className="border-divider flex justify-between border-t pt-2 font-semibold">
          <dt>Total due on delivery</dt>
          <dd className="tabular-nums">{formatPKR(order.total)}</dd>
        </div>
      </dl>

      <footer className="text-muted text-xs">
        Pay the courier when your order arrives. Questions about this order? Quote {order.number}{" "}
        and the phone number used at checkout.
      </footer>
    </article>
  );
}
