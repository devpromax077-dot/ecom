import { Suspense } from "react";
import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { ListingView } from "@/components/store/listing-view";
import { ListingSkeleton } from "@/components/store/skeletons";
import { PageIntro } from "@/components/store/page-intro";
import type { RawSearchParams } from "@/lib/storefront-rules";

export const metadata: Metadata = {
  title: "Top selling",
  description: "The products shoppers order most.",
  alternates: { canonical: "/top-selling" },
};

export default function TopSellingPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <>
      <PageIntro
        wide
        title="Top selling"
        text="The products shoppers order most, with our team's picks alongside."
      />
      <Container className="max-w-[1760px] pt-10 pb-24">
        <Suspense fallback={<ListingSkeleton />}>
          <ListingView
            basePath="/top-selling"
            scope={{ topSelling: true }}
            defaultSort="best-selling"
            searchParams={searchParams}
            emptyTitle="Nothing to show yet"
            emptyHint="Top selling products appear here as orders come in."
          />
        </Suspense>
      </Container>
    </>
  );
}
