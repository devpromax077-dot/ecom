import { Suspense } from "react";
import { site } from "@/content/site";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PageIntro } from "@/components/store/page-intro";
import { ListingSkeleton } from "@/components/store/skeletons";
import { Container } from "@/components/ui/container";
import { PostListing, parsePageParam } from "@/components/content/post-listing";
import { getPublishedPosts } from "@/server/queries/content";
import { breadcrumbJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/store/json-ld";
import type { RawSearchParams } from "@/lib/storefront-rules";

/**
 * Unknown categories show the not-found page with a noindex tag. The HTTP status stays 200 because
 * Cache Components sends the shell first.
 */
export const instant = false;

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
  const listing = await getPublishedPosts({ categorySlug: slug, page: 1 });
  if (!listing?.category) return { title: "Category not found", robots: { index: false } };
  return {
    title: `${listing.category.name} articles`,
    description: `Articles on ${listing.category.name.toLowerCase()} from the ${site.shortName} team.`,
    alternates: { canonical: `/blog/category/${listing.category.slug}` },
  };
}

export default async function BlogCategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const listing = await getPublishedPosts({ categorySlug: slug, page: 1 });
  if (!listing?.category) notFound();
  const category = listing.category;

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: category.name, path: `/blog/category/${category.slug}` },
        ])}
      />
      <PageIntro
        title={category.name}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Blog", href: "/blog" },
          { label: category.name },
        ]}
      />
      <Container className="py-12 lg:py-16">
        <Suspense fallback={<ListingSkeleton />}>
          <CategoryListing slug={category.slug} searchParams={searchParams} />
        </Suspense>
      </Container>
    </>
  );
}

async function CategoryListing({
  slug,
  searchParams,
}: {
  slug: string;
  searchParams: Promise<RawSearchParams>;
}) {
  const raw = await searchParams;
  return <PostListing categorySlug={slug} page={parsePageParam(raw.page)} />;
}
