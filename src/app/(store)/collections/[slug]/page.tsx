import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { JsonLd } from "@/components/store/json-ld";
import { ListingView } from "@/components/store/listing-view";
import { ListingSkeleton } from "@/components/store/skeletons";
import { PageIntro } from "@/components/store/page-intro";
import { getCollection } from "@/server/queries/storefront";
import { breadcrumbJsonLd } from "@/lib/seo";
import type { RawSearchParams } from "@/lib/storefront-rules";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) return { title: "Collection not found", robots: { index: false } };
  return {
    title: collection.seoTitle ?? collection.name,
    description: collection.seoDescription ?? (collection.description || undefined),
    alternates: { canonical: `/collections/${collection.slug}` },
  };
}

/**
 * Unknown slugs are checked before streaming starts, so they get a real 404 status.
 * That needs a blocking route, hence instant = false.
 */
export const instant = false;

export default async function CollectionPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) notFound();

  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Collections", href: "/collections" },
    { label: collection.name },
  ];

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Collections", path: "/collections" },
          { name: collection.name, path: `/collections/${collection.slug}` },
        ])}
      />
      <PageIntro
        wide
        title={collection.name}
        text={collection.description || undefined}
        crumbs={crumbs}
      />
      <Container className="max-w-[1760px] pt-10 pb-24">
        <Suspense fallback={<ListingSkeleton />}>
          <ListingView
            basePath={`/collections/${collection.slug}`}
            scope={{ collectionSlug: collection.slug }}
            defaultSort="featured"
            searchParams={searchParams}
            emptyTitle="No products in this collection yet"
            emptyHint="Check back soon, or browse the full range."
          />
        </Suspense>
      </Container>
    </>
  );
}
