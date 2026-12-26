import type { ReactNode } from "react";
import { CartProvider } from "@/components/cart/cart-provider";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

/** Storefront chrome. The admin area lives outside this group and has its own shell. */
export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <AnnouncementBar />
      <SiteHeader />
      <main id="main" className="flex-1 pb-20 lg:pb-0">
        {children}
      </main>
      <SiteFooter />
      <MobileTabBar />
    </CartProvider>
  );
}
