"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart/cart-provider";

const bar =
  "font-display flex min-h-12 w-full items-center justify-center px-1 text-center text-[0.8125rem] font-semibold tracking-[0.06em] sm:min-h-13 sm:text-sm sm:tracking-[0.1em] uppercase transition-colors";

/**
 * The bar at the foot of a product card. Every press adds one item to the cart and opens checkout. Products
 * sold in several sizes link to their page instead, so the buyer picks the size.
 */
export function CardBuyButton({
  productId,
  slug,
  name,
  hasOptions,
  soldOut,
}: {
  productId: string;
  slug: string;
  name: string;
  hasOptions: boolean;
  soldOut: boolean;
}) {
  const { add } = useCart();
  const router = useRouter();

  if (soldOut) {
    return (
      <p className={`${bar} bg-divider text-muted`}>
        Sold out<span className="sr-only">: {name}</span>
      </p>
    );
  }

  if (hasOptions) {
    return (
      <Link href={`/products/${slug}`} className={`${bar} bg-ink hover:bg-primary text-white`}>
        Choose size<span className="sr-only">: {name}</span>
      </Link>
    );
  }

  function onBuy() {
    add({ productId, variantSku: null, quantity: 1 });
    router.push("/checkout");
  }

  return (
    <button
      type="button"
      onClick={onBuy}
      className={`${bar} bg-ink hover:bg-primary cursor-pointer text-white`}
    >
      Buy now<span className="sr-only">: {name}</span>
    </button>
  );
}
