import Link from "next/link";
import { primaryNav, site } from "@/content/site";
import { Container } from "@/components/ui/container";
import { BagIcon, HeartIcon, SearchIcon, UserIcon } from "./icons";
import { MobileNav } from "./mobile-nav";

const iconLink =
  "h-11 w-11 items-center justify-center rounded-control text-ink hover:bg-petal transition-colors";

export function SiteHeader() {
  return (
    <header className="border-divider sticky top-0 z-40 border-b bg-white/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4 lg:h-20">
        <div className="flex items-center gap-2">
          <MobileNav />
          <Link
            href="/"
            className="font-display text-primary inline-flex min-h-11 items-center text-2xl"
            aria-label={`${site.name} home`}
          >
            {site.name}
          </Link>
        </div>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-8">
            {primaryNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-ink hover:text-primary flex min-h-11 items-center text-sm font-semibold underline-offset-4 hover:underline"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          <Link href="/search" aria-label="Search" className={`${iconLink} inline-flex`}>
            <SearchIcon />
          </Link>
          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className={`${iconLink} hidden sm:inline-flex`}
          >
            <HeartIcon />
          </Link>
          <Link href="/login" aria-label="Account" className={`${iconLink} hidden sm:inline-flex`}>
            <UserIcon />
          </Link>
          <Link href="/cart" aria-label="Cart" className={`${iconLink} relative inline-flex`}>
            <BagIcon />
          </Link>
        </div>
      </Container>
    </header>
  );
}
