import "server-only";
import { formatPKR } from "@/lib/money";
import { absoluteUrl } from "@/lib/seo";
import { sendEmail } from "./mailer";

type OrderForEmail = {
  number: string;
  contact: { name: string; email: string };
  address: { city: string; line1: string };
  items: { name: string; variantTitle?: string | null; quantity: number; lineTotal: number }[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
};

/** Confirmation to the buyer. The link carries the same access token as the confirmation page. */
export async function sendOrderPlaced(order: OrderForEmail, token: string): Promise<void> {
  const lines = order.items.map((item) => {
    const title = item.variantTitle ? `${item.name} (${item.variantTitle})` : item.name;
    return `- ${title} x ${item.quantity}: ${formatPKR(item.lineTotal)}`;
  });
  const text = [
    `Hi ${order.contact.name},`,
    "",
    `Thank you for your order ${order.number}. You will pay cash when it arrives.`,
    "",
    ...lines,
    "",
    `Subtotal: ${formatPKR(order.subtotal)}`,
    ...(order.discount > 0 ? [`Discount: -${formatPKR(order.discount)}`] : []),
    `Delivery: ${order.shipping === 0 ? "Free" : formatPKR(order.shipping)}`,
    `Total to pay on delivery: ${formatPKR(order.total)}`,
    "",
    `Delivering to: ${order.address.line1}, ${order.address.city}`,
    "",
    `Track this order: ${absoluteUrl(`/order/${order.number}?t=${encodeURIComponent(token)}`)}`,
  ].join("\n");

  await sendEmail({
    to: order.contact.email,
    subject: `Order ${order.number} received`,
    text,
  });
}
