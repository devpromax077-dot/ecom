import Link from "next/link";
import { primaryNav, site } from "@/content/site";
import { Container } from "@/components/ui/container";
import { CartLink } from "@/components/cart/cart-link";
import { BrandMark } from "./brand-mark";
import { SearchIcon } from "./icons";
import { MobileNav } from "./mobile-nav";
import { NavDropdown } from "./nav-dropdown";
import { NAV_FIT } from "./nav-fit";

const iconLink =
  "h-11 w-11 items-center justify-center rounded-control text-ink hover:bg-petal transition-colors";

export function SiteHeader() {
  return (
    <header className="border-divider bg-background/95 sticky top-0 z-40 border-b backdrop-blur">
      <Container className="flex h-16 max-w-[1760px] items-center justify-between gap-4 lg:h-20">
        <div className="flex items-center">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center"
            aria-label={`${site.name} home`}
          >
            <BrandMark className="h-10 min-[360px]:h-12 lg:h-14" />
          </Link>
        </div>

        <nav aria-label="Primary" className="hidden min-[480px]:block">
          <ul className="flex items-center gap-6 min-[1400px]:gap-7 2xl:gap-11">
            {primaryNav.map((item) => (
              <li key={item.href} className={NAV_FIT[item.href]?.bar}>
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
          <CartLink />
          <MobileNav />
        </div>
      </Container>
    </header>
  );
}
