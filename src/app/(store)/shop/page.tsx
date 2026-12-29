import { Suspense } from "react";
import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { ListingView } from "@/components/store/listing-view";
import { ListingSkeleton } from "@/components/store/skeletons";
import { PageIntro } from "@/components/store/page-intro";
import type { RawSearchParams } from "@/lib/storefront-rules";

export const metadata: Metadata = {
  title: "Shop all products",
  description: "Every product in the range, filterable by routine step, price and availability.",
  alternates: { canonical: "/shop" },
};

export default function ShopPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return (
    <>
      <PageIntro
        wide
        title="Shop all products"
        text="Every product in the range, by routine step and price."
      />
      <Container className="max-w-[1760px] pt-10 pb-24">
        <Suspense fallback={<ListingSkeleton />}>
          <ListingView
            basePath="/shop"
            scope={{}}
            defaultSort="featured"
            searchParams={searchParams}
            showCategories
            emptyTitle="No products match these filters"
            emptyHint="Try a different routine step or price range."
          />
        </Suspense>
      </Container>
    </>
  );
}
