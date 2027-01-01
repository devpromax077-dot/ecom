import Link from "next/link";
import { footerColumns, site } from "@/content/site";
import { Container } from "@/components/ui/container";
import { BrandMark } from "./brand-mark";
import { SocialLinks } from "./social-links";

export function SiteFooter() {
  return (
    <footer className="bg-primary mt-24 pb-20 text-white lg:pb-0 [&_:focus-visible]:outline-white">
      <Container className="grid max-w-[1760px] gap-x-10 gap-y-14 py-16 lg:grid-cols-[1.3fr_2.7fr] lg:py-20 xl:gap-x-20">
        <div>
          <Link href="/" aria-label={`${site.name} home`} className="inline-flex">
            <BrandMark variant="light" className="h-44 lg:h-52" />
          </Link>
          <SocialLinks className="mt-7" />
          <p className="border-background/50 text-background mt-8 inline-flex items-center gap-3 rounded-full border px-4 py-2 text-sm">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <rect x="2.5" y="6" width="19" height="12" rx="1.5" />
              <circle cx="12" cy="12" r="2.75" />
              <path d="M6 9.5v5M18 9.5v5" strokeLinecap="round" />
            </svg>
            Cash on delivery
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3">
          {footerColumns.map((column) => (
            <nav key={column.heading} aria-label={column.heading}>
              <h2 className="font-sans text-sm font-bold tracking-[0.12em] text-white uppercase">
                {column.heading}
              </h2>
              <ul className="mt-4 lg:mt-5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-background inline-flex min-h-11 items-center underline-offset-4 transition-colors hover:text-white hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </Container>

      <div className="border-background/25 border-t">
        <Container className="text-background max-w-[1760px] py-7 text-sm">
          © {site.name}. All rights reserved.
        </Container>
      </div>
    </footer>
  );
}
