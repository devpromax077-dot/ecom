import { ORDER_STATUS_LABEL, type OrderStatus, type PaymentStatus } from "@/lib/order-rules";

const TONE: Record<OrderStatus, string> = {
  pending: "bg-accent/30 text-ink",
  confirmed: "bg-petal text-ink",
  processing: "bg-petal text-ink",
  shipped: "bg-primary/10 text-primary",
  delivered: "bg-success/15 text-success",
  cancelled: "bg-divider text-muted",
  returned: "bg-danger/10 text-danger",
  refunded: "bg-divider text-ink",
};

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[status]}`}
    >
      {ORDER_STATUS_LABEL[status]}
    </span>
  );
}

const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  unpaid: "Cash on delivery, not yet paid",
  paid: "Paid on delivery",
  refunded: "Refunded",
};

export function paymentLabel(status: PaymentStatus): string {
  return PAYMENT_LABEL[status];
}
