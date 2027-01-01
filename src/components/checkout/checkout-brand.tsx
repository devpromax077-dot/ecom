import Link from "next/link";
import { BrandMark } from "@/components/layout/brand-mark";
import { BagIcon } from "@/components/layout/icons";
import { site } from "@/content/site";

export function BrandLink({
  className,
  variant,
}: {
  className?: string;
  variant?: "full" | "wide";
}) {
  return (
    <Link
      href="/"
      aria-label={`${site.name} home`}
      className="inline-flex min-h-11 items-center justify-center"
    >
      <BrandMark variant={variant} className={className} />
    </Link>
  );
}

export function CartBackLink() {
  return (
    <Link
      href="/cart"
      aria-label="Back to your cart"
      className="text-ink hover:text-primary -mr-2.5 inline-flex size-11 shrink-0 items-center justify-center transition-colors"
    >
      <BagIcon />
    </Link>
  );
}

/** Top bar for phones, and for the loading and empty states on every screen. */
export function CheckoutHeader({ className = "" }: { className?: string }) {
  return (
    <header
      className={`border-divider bg-background flex h-20 items-center justify-between border-b px-4 sm:px-6 lg:px-12 ${className}`}
    >
      <BrandLink />
      <CartBackLink />
    </header>
  );
}
