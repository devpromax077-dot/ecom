import { Suspense } from "react";
import { site } from "@/content/site";
import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { inputClass } from "@/components/ui/field";
import { ListingView } from "@/components/store/listing-view";
import { ListingSkeleton } from "@/components/store/skeletons";
import { PageIntro } from "@/components/store/page-intro";
import { parseListingParams, type RawSearchParams } from "@/lib/storefront-rules";

export const metadata: Metadata = {
  title: "Search",
  description: `Search the ${site.shortName} range by name, keyword or SKU.`,
  // Search result pages add no value to search engines and would multiply indexable URLs.
  robots: { index: false, follow: true },
};

export default function SearchPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return (
    <>
      <PageIntro wide title="Search" text="Find products by name, keyword or SKU." />
      <Container className="max-w-[1760px] pt-10 pb-24">
        <Suspense fallback={<ListingSkeleton />}>
          <SearchResults searchParams={searchParams} />
        </Suspense>
      </Container>
    </>
  );
}

async function SearchResults({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const raw = await searchParams;
  const { q } = parseListingParams(raw, "featured");

  if (!q) {
    return (
      <form action="/search" method="get" role="search" className="flex max-w-xl gap-3">
        <label htmlFor="search-term" className="sr-only">
          Search products
        </label>
        <input
          id="search-term"
          name="q"
          type="search"
          placeholder="Search products"
          className={`${inputClass} h-12 flex-1`}
        />
        <Button type="submit" size="md">
          Search
        </Button>
      </form>
    );
  }

  return (
    <ListingView
      basePath="/search"
      scope={{}}
      defaultSort="featured"
      searchParams={searchParams}
      searchMode
      emptyTitle={`No products match "${q}"`}
      emptyHint="Check the spelling, or try a shorter word such as cleanser or serum."
    />
  );
}
