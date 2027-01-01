import Link from "next/link";
import { Container } from "@/components/ui/container";
import type { NavLink } from "@/content/site";
import { breadcrumbJsonLd } from "@/lib/seo";
import type { RawSearchParams } from "@/lib/storefront-rules";
import { Suspense } from "react";
import { JsonLd } from "./json-ld";
import { ListingView } from "./listing-view";
import { PageIntro } from "./page-intro";
import { ListingSkeleton } from "./skeletons";

/** Every published product in one admin category, with shortcuts to narrower collections. */
export function CategoryPage({
  slug,
  title,
  text,
  links,
  searchParams,
}: {
  /** The category's slug in admin. The page lives at the same path. */
  slug: string;
  title: string;
  text: string;
  links: NavLink[];
  searchParams: Promise<RawSearchParams>;
}) {
  const path = `/${slug}`;
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: title, path },
        ])}
      />
      <PageIntro
        wide
        title={title}
        text={text}
        crumbs={[{ label: "Home", href: "/" }, { label: title }]}
      />
      <Container className="max-w-[1760px] pt-8 pb-24">
        <nav aria-label={`${title} ranges`}>
          <ul className="flex flex-wrap gap-2.5">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="border-line text-ink hover:border-primary hover:text-primary inline-flex min-h-11 items-center rounded-full border bg-white px-5 text-sm font-semibold transition-colors"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-10">
          <Suspense fallback={<ListingSkeleton />}>
            <ListingView
              basePath={path}
              scope={{ categorySlug: slug }}
              defaultSort="featured"
              searchParams={searchParams}
              emptyTitle={`No ${title.toLowerCase()} products to show`}
              emptyHint="Try clearing a filter, or browse the full range."
            />
          </Suspense>
        </div>
      </Container>
    </>
  );
}
