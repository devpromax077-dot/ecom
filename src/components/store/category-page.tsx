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
      <PageIntro title={title} text={text} />
      <Container className="pt-7 pb-16">
        <Suspense fallback={<ListingSkeleton />}>
          <ListingView
            basePath={path}
            scope={{ categorySlug: slug }}
            defaultSort="featured"
            searchParams={searchParams}
            rangeLinks={links}
            emptyTitle={`No ${title.toLowerCase()} products to show`}
            emptyHint="Try clearing a filter, or browse the full range."
          />
        </Suspense>
      </Container>
    </>
  );
}
