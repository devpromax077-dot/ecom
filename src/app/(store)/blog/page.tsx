import { Suspense } from "react";
import { site } from "@/content/site";
import type { Metadata } from "next";
import { PageIntro } from "@/components/store/page-intro";
import { ListingSkeleton } from "@/components/store/skeletons";
import { Container } from "@/components/ui/container";
import { PostListing, parsePageParam } from "@/components/content/post-listing";
import type { RawSearchParams } from "@/lib/storefront-rules";

export const metadata: Metadata = {
  title: "Blog",
  description: `Routine guides and ingredient notes from the ${site.shortName} team.`,
  alternates: { canonical: "/blog" },
};

type Props = { searchParams: Promise<RawSearchParams> };

export default function BlogPage({ searchParams }: Props) {
  return (
    <>
      <PageIntro
        title="Blog"
        text="Routine guides and ingredient notes, written to be read in a few minutes."
        crumbs={[{ label: "Home", href: "/" }, { label: "Blog" }]}
      />
      <Container className="py-12 lg:py-16">
        <Suspense fallback={<ListingSkeleton />}>
          <BlogListing searchParams={searchParams} />
        </Suspense>
      </Container>
    </>
  );
}

async function BlogListing({ searchParams }: Props) {
  const raw = await searchParams;
  return <PostListing page={parsePageParam(raw.page)} />;
}
