import { Suspense } from "react";
import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { ListingView } from "@/components/store/listing-view";
import { ListingSkeleton } from "@/components/store/skeletons";
import { PageIntro } from "@/components/store/page-intro";
import type { RawSearchParams } from "@/lib/storefront-rules";

export const metadata: Metadata = {
  title: "New arrivals",
  description: "The newest products in the range.",
  alternates: { canonical: "/new-arrivals" },
};

export default function NewArrivalsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <>
      <PageIntro wide title="New arrivals" text="The newest products, most recent first." />
      <Container className="max-w-[1760px] pt-10 pb-24">
        <Suspense fallback={<ListingSkeleton />}>
          <ListingView
            basePath="/new-arrivals"
            scope={{}}
            defaultSort="newest"
            searchParams={searchParams}
            emptyTitle="No new products yet"
            emptyHint="Check back soon."
          />
        </Suspense>
      </Container>
    </>
  );
}
