"use client";

import Link from "next/link";
import { BagIcon } from "@/components/layout/icons";
import { useCart } from "@/components/cart/cart-provider";

/** Cart link with the item count. The count appears only after the browser cart has loaded. */
export function CartLink({ variant = "header" }: { variant?: "header" | "tab" }) {
  const { count, ready } = useCart();
  const shown = ready && count > 0 ? (count > 99 ? "99+" : String(count)) : null;

  if (variant === "tab") {
    return (
      <Link
        href="/cart"
        className="text-ink flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold"
      >
        <span className="relative inline-flex">
          <BagIcon />
          {shown ? <CountBadge>{shown}</CountBadge> : null}
        </span>
        Cart
      </Link>
    );
  }

  return (
    <Link
      href="/cart"
      aria-label={shown ? `Cart, ${count} items` : "Cart"}
      className="text-ink hover:bg-petal inline-flex size-11 items-center justify-center rounded-full transition-colors"
    >
      <span className="relative inline-flex">
        <BagIcon />
        {shown ? <CountBadge>{shown}</CountBadge> : null}
      </span>
    </Link>
  );
}

function CountBadge({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      className="bg-primary absolute -top-2 -right-2.5 grid min-w-5 place-items-center rounded-full px-1 text-[11px] leading-5 font-bold text-white"
    >
      {children}
    </span>
  );
}
