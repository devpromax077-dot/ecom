import { Suspense } from "react";
import type { Metadata } from "next";
import { CampaignBanner } from "@/components/home/campaign-banner";
import { CollectionTiles } from "@/components/home/collection-tiles";
import { FaqTeaser } from "@/components/home/faq-teaser";
import { HomeHero } from "@/components/home/home-hero";
import { Ticker } from "@/components/home/ticker";
import { ProductRail } from "@/components/home/product-rail";
import { RoutinePath } from "@/components/home/routine-path";
import { SectionHeader } from "@/components/home/section-header";
import { TrustBar } from "@/components/home/trust-bar";
import { Reveal } from "@/components/motion/reveal";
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
        <Reveal className="py-10 lg:py-14">
          <CampaignBanner campaign={home.campaign} />
        </Reveal>
      ) : null}

      {home.concerns.length > 0 ? (
        <Reveal>
          <section aria-labelledby="shop-concern-heading">
            <Container className="py-10 lg:py-14">
              <SectionHeader
                id="shop-concern-heading"
                title="Shop by concern"
                href="/collections"
                linkLabel="All concerns"
              />
              <div className="mt-7 lg:mt-9">
                <CollectionTiles collections={home.concerns.slice(0, 4)} columns={4} />
              </div>
            </Container>
          </section>
        </Reveal>
      ) : null}

      <Container className="py-10 lg:py-14">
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
