"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart/cart-provider";

const bar =
  "rounded-control mx-2.5 mb-2.5 flex min-h-11 items-center justify-center px-2 text-center text-[0.9375rem] font-semibold transition-colors sm:mx-4 sm:mb-4 sm:min-h-12 sm:text-base in-data-[view=list]:mt-2.5 in-data-[view=list]:sm:mt-4 in-data-[view=list]:sm:mr-6 in-data-[view=list]:sm:w-44 in-data-[view=list]:sm:shrink-0";

/**
 * The button at the foot of a product card. Every press adds one item to the cart and opens checkout. Products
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
      <Link href={`/products/${slug}`} className={`${bar} bg-rose hover:bg-rose-hover text-white`}>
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
      className={`${bar} bg-rose hover:bg-rose-hover cursor-pointer text-white`}
    >
      Buy now<span className="sr-only">: {name}</span>
    </button>
  );
}
