import Link from "next/link";
import { CartLink } from "@/components/cart/cart-link";
import { HomeIcon, SearchIcon, UserIcon } from "./icons";

const items = [
  { label: "Home", href: "/", Icon: HomeIcon },
  { label: "Search", href: "/search", Icon: SearchIcon },
  { label: "Account", href: "/account", Icon: UserIcon },
];

export function MobileTabBar() {
  return (
    <nav
      aria-label="Quick links"
      className="border-divider fixed inset-x-0 bottom-0 z-40 border-t bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="grid grid-cols-4">
        {items.map(({ label, href, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="text-ink flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold"
            >
              <Icon />
              {label}
            </Link>
          </li>
        ))}
        <li>
          <CartLink variant="tab" />
        </li>
      </ul>
    </nav>
  );
}
