import Link from "next/link";
import { footerColumns, site } from "@/content/site";
import { Container } from "@/components/ui/container";

export function SiteFooter() {
  return (
    <footer className="border-divider bg-surface mt-24 border-t pb-24 lg:pb-0">
      <Container className="grid max-w-[1760px] gap-12 py-16 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <p className="font-display text-primary text-2xl">{site.name}</p>
          <p className="text-muted mt-3 max-w-xs text-sm">{site.tagline}</p>
        </div>

        {footerColumns.map((column) => (
          <nav key={column.heading} aria-label={column.heading}>
            <h2 className="text-muted text-xs font-semibold tracking-wider uppercase">
              {column.heading}
            </h2>
            <ul className="mt-4 space-y-3">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-ink hover:text-primary flex min-h-11 items-center text-sm"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>

      <Container className="border-divider text-muted max-w-[1760px] border-t py-6 text-xs">
        © {site.name}. All rights reserved.
      </Container>
    </footer>
  );
}
