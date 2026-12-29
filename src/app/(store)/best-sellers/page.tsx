import { Suspense } from "react";
import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { ListingView } from "@/components/store/listing-view";
import { ListingSkeleton } from "@/components/store/skeletons";
import { PageIntro } from "@/components/store/page-intro";
import type { RawSearchParams } from "@/lib/storefront-rules";

export const metadata: Metadata = {
  title: "Best sellers",
  description: "The products we recommend most often, chosen by our team.",
  alternates: { canonical: "/best-sellers" },
};

export default function BestSellersPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <>
      <PageIntro
        wide
        title="Best sellers"
        text="Our most recommended products, chosen by the team."
      />
      <Container className="max-w-[1760px] pt-10 pb-24">
        <Suspense fallback={<ListingSkeleton />}>
          <ListingView
            basePath="/best-sellers"
            scope={{ bestsellers: true }}
            defaultSort="featured"
            searchParams={searchParams}
            emptyTitle="No best sellers match these filters"
            emptyHint="Try clearing a filter."
          />
        </Suspense>
      </Container>
    </>
  );
}
