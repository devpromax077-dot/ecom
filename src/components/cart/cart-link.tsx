"use client";

import { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { BagIcon } from "@/components/layout/icons";
import { useCart } from "@/components/cart/cart-provider";

gsap.registerPlugin(useGSAP);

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
      className="bg-primary hover:bg-primary-hover rounded-control inline-flex h-11 min-w-11 items-center justify-center gap-2.5 px-3 text-white transition-colors sm:ml-1 xl:px-4"
    >
      <BagIcon />
      {shown ? <CountBadge plain>{shown}</CountBadge> : null}
    </Link>
  );
}

/** The badge pops whenever its count changes, which is the add-to-cart feedback. */
function CountBadge({ children, plain = false }: { children: string; plain?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ref.current,
          { scale: 0.5 },
          { scale: 1, duration: 0.55, ease: "back.out(2.4)" },
        );
      });
    },
    { scope: ref, dependencies: [children] },
  );

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={
        plain
          ? "inline-block text-sm font-bold text-white tabular-nums"
          : "bg-primary absolute -top-2.5 -right-3 grid min-w-4.5 place-items-center rounded-full px-1 text-[11px] leading-4.5 font-bold text-white"
      }
    >
      {children}
    </span>
  );
}
