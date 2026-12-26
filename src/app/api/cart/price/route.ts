import { NextResponse } from "next/server";
import { priceCart } from "@/server/services/cart";
import { pricingRequestSchema } from "@/validation/checkout";

/** Authoritative cart prices, stock and delivery charge for the cart and checkout pages. */
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = pricingRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Check your cart and try again." }, { status: 400 });
  }

  const pricing = await priceCart({
    lines: parsed.data.lines.map((line) => ({
      productId: line.productId,
      variantSku: line.variantSku ?? null,
      quantity: line.quantity,
    })),
    couponCode: parsed.data.couponCode ?? null,
    city: parsed.data.city ?? null,
  });

  return NextResponse.json(pricing, { headers: { "Cache-Control": "no-store" } });
}
