import Link from "next/link";
import { primaryNav, site } from "@/content/site";
import { Container } from "@/components/ui/container";
import { CartLink } from "@/components/cart/cart-link";
import { SearchIcon, UserIcon } from "./icons";
import { MobileNav } from "./mobile-nav";
import { NavDropdown } from "./nav-dropdown";

const iconLink =
  "h-11 w-11 items-center justify-center rounded-control text-ink hover:bg-petal transition-colors";

export function SiteHeader() {
  return (
    <header className="border-divider sticky top-0 z-40 border-b bg-white/95 backdrop-blur">
      <Container className="flex h-16 max-w-[1760px] items-center justify-between gap-4 lg:h-20">
        <div className="flex items-center gap-1 sm:gap-2">
          <MobileNav />
          <Link
            href="/"
            className="font-display text-ink inline-flex min-h-11 items-center text-lg whitespace-nowrap min-[360px]:text-2xl"
            aria-label={`${site.name} home`}
          >
            {site.name}
          </Link>
        </div>

        <nav aria-label="Primary" className="hidden xl:block">
          <ul className="flex items-center gap-7 2xl:gap-11">
            {primaryNav.map((item) => (
              <li key={item.href}>
                {item.children ? (
                  <NavDropdown label={item.label} links={item.children} />
                ) : (
                  <Link
                    href={item.href}
                    className="font-display text-ink hover:text-primary flex min-h-11 items-center text-sm font-medium tracking-[0.1em] whitespace-nowrap uppercase transition-colors"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center sm:gap-1">
          <Link href="/search" aria-label="Search" className={`${iconLink} inline-flex`}>
            <SearchIcon />
          </Link>
          <Link
            href="/account"
            aria-label="Account"
            className={`${iconLink} hidden sm:inline-flex`}
          >
            <UserIcon />
          </Link>
          <CartLink />
        </div>
      </Container>
    </header>
  );
}
