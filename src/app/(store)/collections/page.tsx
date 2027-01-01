import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CollectionTiles } from "@/components/home/collection-tiles";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/store/empty-state";
import { PageIntro } from "@/components/store/page-intro";
import { ListingSkeleton } from "@/components/store/skeletons";
import { getCollections } from "@/server/queries/storefront";

export const metadata: Metadata = {
  title: "Collections",
  description: "Browse the range by routine step, skin concern, and bundles.",
  alternates: { canonical: "/collections" },
};

export default function CollectionsPage() {
  return (
    <>
      <PageIntro title="Collections" text="Browse by routine step, by concern, or by range." />
      <Container className="pt-7 pb-16">
        <Suspense fallback={<ListingSkeleton />}>
          <CollectionSections />
        </Suspense>
      </Container>
    </>
  );
}

async function CollectionSections() {
  const [types, concerns, ranges] = await Promise.all([
    getCollections(["type"]),
    getCollections(["concern"]),
    getCollections(["range", "merch"]),
  ]);

  if (types.length === 0 && concerns.length === 0 && ranges.length === 0) {
    return (
      <EmptyState title="No collections yet">
        <p>
          <Link href="/shop" className="text-primary font-semibold underline underline-offset-4">
            Browse all products
          </Link>
        </p>
      </EmptyState>
    );
  }

  return (
    <div className="space-y-16">
      {types.length > 0 ? (
        <section aria-labelledby="by-type-heading">
          <h2 id="by-type-heading" className="text-h2">
            By routine step
          </h2>
          <div className="mt-8">
            <CollectionTiles collections={types} />
          </div>
        </section>
      ) : null}
      {concerns.length > 0 ? (
        <section aria-labelledby="by-concern-heading">
          <h2 id="by-concern-heading" className="text-h2">
            By concern
          </h2>
          <div className="mt-8">
            <CollectionTiles collections={concerns} columns={4} />
          </div>
        </section>
      ) : null}
      {ranges.length > 0 ? (
        <section aria-labelledby="by-range-heading">
          <h2 id="by-range-heading" className="text-h2">
            Ranges and bundles
          </h2>
          <div className="mt-8">
            <CollectionTiles collections={ranges} columns={4} />
          </div>
        </section>
      ) : null}
    </div>
  );
}
