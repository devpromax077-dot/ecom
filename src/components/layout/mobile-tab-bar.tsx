import Link from "next/link";
import { BagIcon, HeartIcon, HomeIcon, SearchIcon } from "./icons";

const items = [
  { label: "Home", href: "/", Icon: HomeIcon },
  { label: "Search", href: "/search", Icon: SearchIcon },
  { label: "Wishlist", href: "/wishlist", Icon: HeartIcon },
  { label: "Cart", href: "/cart", Icon: BagIcon },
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
      </ul>
    </nav>
  );
}
