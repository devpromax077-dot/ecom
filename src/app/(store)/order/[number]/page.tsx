import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderSummary } from "@/components/orders/order-summary";
import { Container } from "@/components/ui/container";
import { getCurrentUser } from "@/server/auth/guards";
import { getOrderForViewer } from "@/server/queries/orders";

/** Blocking, so an unknown or unauthorised order returns a real 404 before anything streams. */
export const instant = false;

export const metadata: Metadata = {
  title: "Order confirmation",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ number: string }>;
  searchParams: Promise<{ t?: string | string[] }>;
};

export default async function OrderPage({ params, searchParams }: Props) {
  const { number } = await params;
  const { t } = await searchParams;
  const token = typeof t === "string" ? t : null;
  const user = await getCurrentUser();
  const order = await getOrderForViewer(number, { userId: user?.id ?? null, token });
  if (!order) notFound();

  return (
    <Container className="py-10 lg:py-14">
      <OrderSummary order={order} confirmation />
    </Container>
  );
}
