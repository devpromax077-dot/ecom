import type { ReactNode } from "react";
import { CartProvider } from "@/components/cart/cart-provider";

/** Checkout has no menus, so nothing competes with finishing the order. */
export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
    </CartProvider>
  );
}
