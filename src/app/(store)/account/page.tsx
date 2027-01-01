import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/account/sign-out-button";
import { formatOrderDate, statusLabel } from "@/components/orders/order-summary";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { formatPKR } from "@/lib/money";
import { getCurrentUser } from "@/server/auth/guards";
import { listOrdersForUser } from "@/server/queries/orders";

export const instant = false;

export const metadata: Metadata = {
  title: "Your account",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");
  const orders = await listOrdersForUser(user.id);

  return (
    <Container className="py-10 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-h1">Hello, {user.name.split(" ")[0]}</h1>
          <p className="text-muted mt-2 text-sm">{user.email}</p>
        </div>
        <SignOutButton />
      </div>

      <section className="mt-12" aria-labelledby="orders-heading">
        <h2 id="orders-heading" className="text-h3">
          Your orders
        </h2>
        {orders.length === 0 ? (
          <div className="rounded-card mt-6 bg-white p-8 shadow-sm">
            <p className="text-ink font-semibold">No orders yet.</p>
            <div className="mt-4">
              <Button href="/shop">Start shopping</Button>
            </div>
          </div>
        ) : (
          <ul className="divide-divider rounded-card mt-6 divide-y overflow-hidden bg-white shadow-sm">
            {orders.map((order) => (
              <li key={order.number}>
                <Link
                  href={`/account/orders/${order.number}`}
                  className="hover:bg-surface flex flex-wrap items-center justify-between gap-4 p-5 transition-colors"
                >
                  <div>
                    <p className="text-ink font-semibold">Order {order.number}</p>
                    <p className="text-muted text-sm">{formatOrderDate(order.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-ink font-semibold tabular-nums">{formatPKR(order.total)}</p>
                    <p className="text-muted text-sm">{statusLabel(order.status)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Container>
  );
}
