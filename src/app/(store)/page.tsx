import { Suspense } from "react";
import type { Metadata } from "next";
import { routineSteps } from "@/content/site";
import { CampaignBanner } from "@/components/home/campaign-banner";
import { CollectionTiles } from "@/components/home/collection-tiles";
import { ProductRail } from "@/components/home/product-rail";
import { TrustBar } from "@/components/home/trust-bar";
import { RoutinePath } from "@/components/home/routine-path";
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

      <section className="bg-surface">
        <Container className="grid gap-12 py-16 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:py-24">
          <Reveal>
            <p className="text-primary text-sm font-semibold tracking-wider uppercase">
              Your routine
            </p>
            <h1 className="text-display mt-4">Five steps. The right product for each one.</h1>
            <p className="text-muted mt-6 max-w-prose text-lg">
              Start with the step you need, or build a complete routine for your skin in one order.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="/shop" size="lg">
                Shop all products
              </Button>
              <Button href="/collections" variant="secondary" size="lg">
                Shop by concern
              </Button>
            </div>
          </Reveal>
          {/* The routine steps arrive one after another: the homepage's one authored moment. */}
          <Reveal selector="li" delay={0.15}>
            <RoutinePath />
          </Reveal>
        </Container>
      </section>

      <TrustBar />

      <Suspense fallback={<ListingSkeleton />}>
        <HomeSections />
      </Suspense>
    </>
  );
}

async function HomeSections() {
  const home = await getHome();
  return (
    <>
      {home.campaign ? (
        <Reveal className="py-16 lg:py-24">
          <CampaignBanner campaign={home.campaign} />
        </Reveal>
      ) : null}

      {home.types.length > 0 ? (
        <Reveal>
          <section
            aria-labelledby="shop-routine-heading"
            className="mx-auto max-w-(--container-page) px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
          >
            <p className="text-primary text-sm font-semibold tracking-wider uppercase">
              Build your routine
            </p>
            <h2 id="shop-routine-heading" className="text-h2 mt-2">
              Shop by routine step
            </h2>
            <p className="text-muted mt-3 max-w-prose">
              {routineSteps.map((step) => step.label).join(", ")}: each step has its own range.
            </p>
            <div className="mt-10">
              <CollectionTiles collections={home.types} />
            </div>
          </section>
        </Reveal>
      ) : null}

      <Reveal>
        <ProductRail
          id="featured-heading"
          eyebrow="Handpicked"
          title="Featured products"
          href="/shop?sort=featured"
          products={home.featured}
        />
      </Reveal>

      {home.concerns.length > 0 ? (
        <Reveal>
          <section
            aria-labelledby="shop-concern-heading"
            className="bg-surface border-divider border-y"
          >
            <div className="mx-auto max-w-(--container-page) px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
              <p className="text-primary text-sm font-semibold tracking-wider uppercase">
                Start with a concern
              </p>
              <h2 id="shop-concern-heading" className="text-h2 mt-2">
                Shop by concern
              </h2>
              <div className="mt-10">
                <CollectionTiles collections={home.concerns} />
              </div>
            </div>
          </section>
        </Reveal>
      ) : null}

      <Reveal>
        <ProductRail
          id="bestsellers-heading"
          eyebrow="The shortlist"
          title="Best sellers"
          href="/best-sellers"
          products={home.bestsellers}
        />
      </Reveal>
    </>
  );
}
