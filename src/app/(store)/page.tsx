import { Suspense } from "react";
import type { Metadata } from "next";
import { ArticleTeasers } from "@/components/home/article-teasers";
import { CampaignBanner } from "@/components/home/campaign-banner";
import { CollectionTiles } from "@/components/home/collection-tiles";
import { FaqTeaser } from "@/components/home/faq-teaser";
import { HomeHero } from "@/components/home/home-hero";
import { Ticker } from "@/components/home/ticker";
import { ProductRail } from "@/components/home/product-rail";
import { RoutinePath } from "@/components/home/routine-path";
import { TrustBar } from "@/components/home/trust-bar";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { JsonLd } from "@/components/store/json-ld";
import { ListingSkeleton } from "@/components/store/skeletons";
import { getHome } from "@/server/queries/storefront";
import { organizationJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={organizationJsonLd()} />

      <HomeHero />
      <Ticker />
      <TrustBar />

      <Suspense fallback={<ListingSkeleton />}>
        <HomeSections />
      </Suspense>

      <Reveal>
        <FaqTeaser />
      </Reveal>

      <Suspense fallback={null}>
        <Reveal>
          <ArticleTeasers />
        </Reveal>
      </Suspense>
    </>
  );
}

async function HomeSections() {
  const home = await getHome();
  return (
    <>
      <Reveal>
        <ProductRail
          id="featured-heading"
          title="Explore products"
          href="/shop?sort=featured"
          products={home.products}
        />
      </Reveal>

      {home.campaign ? (
        <Reveal className="py-16 lg:py-24">
          <CampaignBanner campaign={home.campaign} />
        </Reveal>
      ) : null}

      {home.concerns.length > 0 ? (
        <Reveal>
          <section
            aria-labelledby="shop-concern-heading"
            className="mx-auto max-w-[1760px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="shop-concern-heading" className="text-h2">
                Shop by concern
              </h2>
              <Button href="/collections" variant="secondary">
                All concerns
              </Button>
            </div>
            <div className="mt-10">
              <CollectionTiles collections={home.concerns.slice(0, 4)} columns={4} />
            </div>
          </section>
        </Reveal>
      ) : null}

      <Container className="max-w-[1760px] py-16 lg:py-20">
        <Reveal selector="li">
          <RoutinePath />
        </Reveal>
      </Container>

      <Reveal>
        <ProductRail
          id="bestsellers-heading"
          title="Best sellers"
          href="/best-sellers"
          products={home.bestsellers.slice(0, 3)}
        />
      </Reveal>
    </>
  );
}
