import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { OrderSummary } from "@/components/orders/order-summary";
import { Container } from "@/components/ui/container";
import { getCurrentUser } from "@/server/auth/guards";
import { getOrderForViewer } from "@/server/queries/orders";

export const instant = false;

export const metadata: Metadata = {
  title: "Order details",
  robots: { index: false, follow: false },
};

export default async function AccountOrderPage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/account/orders/${number}`)}`);

  const order = await getOrderForViewer(number, { userId: user.id, token: null });
  if (!order) notFound();

  return (
    <Container className="py-10 lg:py-14">
      <Link
        href="/account"
        className="text-primary text-sm font-semibold underline underline-offset-4"
      >
        Back to your account
      </Link>
      <div className="mt-6">
        <OrderSummary order={order} showPhone />
      </div>
    </Container>
  );
}
