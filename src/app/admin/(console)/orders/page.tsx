import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { OrderStatusPill, paymentLabel } from "@/components/admin/order-status-pill";
import { formatPKR } from "@/lib/money";
import { ORDER_STATUS_LABEL, ORDER_STATUSES, type OrderStatus } from "@/lib/order-rules";
import { listAdminOrders, type AdminOrderList } from "@/server/queries/admin-orders";

export const metadata: Metadata = { title: "Orders" };

// Filters and pages arrive in the URL, so the list is read on the server for every navigation.
export const instant = false;

const dateFormat = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Karachi",
});

type Params = { status?: string; q?: string; page?: string };

export default function OrdersPage({ searchParams }: { searchParams: Promise<Params> }) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      <h1 className="text-ink font-display text-3xl">Orders</h1>
      <Suspense fallback={<p className="text-muted">Loading orders…</p>}>
        <OrdersList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function hrefFor(params: { status?: string; q?: string; page?: number }): string {
  const search = new URLSearchParams();
  if (params.status) search.set("status", params.status);
  if (params.q) search.set("q", params.q);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const query = search.toString();
  return query ? `/admin/orders?${query}` : "/admin/orders";
}

async function OrdersList({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const q = (params.q ?? "").slice(0, 80);
  const status = (ORDER_STATUSES as readonly string[]).includes(params.status ?? "")
    ? (params.status as OrderStatus)
    : undefined;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const list = await listAdminOrders({ status, q, page });

  return (
    <div className="grid min-w-0 gap-6">
      <nav aria-label="Filter by status">
        <ul className="flex flex-wrap gap-2">
          <StatusTab href={hrefFor({ q })} label="All" count={list.counts.all} active={!status} />
          {ORDER_STATUSES.map((value) => (
            <StatusTab
              key={value}
              href={hrefFor({ status: value, q })}
              label={ORDER_STATUS_LABEL[value]}
              count={list.counts[value]}
              active={status === value}
            />
          ))}
        </ul>
      </nav>

      <form method="get" role="search" className="flex flex-wrap items-end gap-3">
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <label className="text-ink grid gap-1 text-sm font-semibold">
          Search
          <input
            name="q"
            defaultValue={q}
            placeholder="Order number, name, phone or email"
            className="border-line rounded-control min-h-11 w-80 max-w-full border bg-white px-3"
          />
        </label>
        <button
          type="submit"
          className="border-primary text-primary rounded-control min-h-11 border bg-white px-4 font-semibold"
        >
          Search
        </button>
      </form>

      <OrdersTable list={list} status={status} q={q} />
    </div>
  );
}

function StatusTab({
  href,
  label,
  count,
  active,
}: {
  href: string;
  label: string;
  count: number;
  active: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`rounded-control inline-flex min-h-11 items-center gap-2 border px-3 text-sm font-semibold ${
          active
            ? "border-primary bg-petal text-ink"
            : "border-line text-ink hover:border-primary bg-white"
        }`}
      >
        {label}
        <span className="text-muted tabular-nums">{count}</span>
      </Link>
    </li>
  );
}

function OrdersTable({
  list,
  status,
  q,
}: {
  list: AdminOrderList;
  status?: OrderStatus;
  q: string;
}) {
  if (list.rows.length === 0) {
    return (
      <div className="border-line rounded-card border bg-white p-8 text-center">
        <p className="text-ink font-semibold">No orders match.</p>
        <p className="text-muted mt-2 text-sm">Try another status or search.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="border-line rounded-card overflow-x-auto border bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">Orders, newest first</caption>
          <thead className="bg-surface text-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                Order
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Placed
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Customer
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                City
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Items
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Total
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Status
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Payment
              </th>
            </tr>
          </thead>
          <tbody className="divide-divider divide-y">
            {list.rows.map((row) => (
              <tr key={row.number} className="hover:bg-surface">
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/orders/${row.number}`}
                    className="text-primary font-semibold underline underline-offset-4"
                  >
                    {row.number}
                  </Link>
                </td>
                <td className="text-muted px-4 py-3 whitespace-nowrap">
                  {dateFormat.format(new Date(row.createdAt))}
                </td>
                <td className="px-4 py-3">
                  <p className="text-ink font-semibold">{row.customer}</p>
                  <p className="text-muted">{row.phone}</p>
                </td>
                <td className="text-ink px-4 py-3">{row.city}</td>
                <td className="text-ink px-4 py-3 text-right tabular-nums">{row.itemCount}</td>
                <td className="text-ink px-4 py-3 text-right font-semibold tabular-nums">
                  {formatPKR(row.total)}
                </td>
                <td className="px-4 py-3">
                  <OrderStatusPill status={row.status} />
                </td>
                <td className="text-muted px-4 py-3">{paymentLabel(row.paymentStatus)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <nav aria-label="Pages" className="flex items-center justify-between text-sm">
        <p className="text-muted">
          Page {list.page} of {list.pages} · {list.matching} orders
        </p>
        <div className="flex gap-2">
          {list.page > 1 ? (
            <Link
              href={hrefFor({ status, q, page: list.page - 1 })}
              className="text-primary font-semibold underline underline-offset-4"
            >
              Previous
            </Link>
          ) : null}
          {list.page < list.pages ? (
            <Link
              href={hrefFor({ status, q, page: list.page + 1 })}
              className="text-primary font-semibold underline underline-offset-4"
            >
              Next
            </Link>
          ) : null}
        </div>
      </nav>
    </div>
  );
}
