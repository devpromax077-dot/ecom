import type { Metadata } from "next";
import { site } from "@/content/site";
import { TrackOrderForm } from "@/components/orders/track-order-form";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: "Track your order",
  description: `Check the status of your ${site.shortName} order with your order number and phone number.`,
  robots: { index: false, follow: false },
};

export default function TrackOrderPage() {
  return (
    <Container className="py-10 lg:py-14">
      <h1 className="text-h1">Track your order</h1>
      <p className="text-muted mt-3 max-w-prose">
        Enter the order number from your confirmation and the mobile number you used at checkout.
      </p>
      <div className="mt-8">
        <TrackOrderForm />
      </div>
    </Container>
  );
}
