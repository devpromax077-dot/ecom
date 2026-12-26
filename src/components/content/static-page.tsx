import type { Metadata } from "next";
import { PageIntro } from "@/components/store/page-intro";
import { Container } from "@/components/ui/container";
import { MarkdownBody } from "./markdown-body";
import type { PageDetail } from "@/server/queries/content-data";
import { summarize } from "@/lib/markdown-lite";

/**
 * Metadata for a content page. A missing or unpublished page is marked not indexable. Without a
 * search description, the first words of the page text are used.
 */
export function staticPageMetadata(slug: string, page: PageDetail | null): Metadata {
  if (!page) return { title: "Page not found", robots: { index: false } };
  return {
    title: page.seoTitle ?? page.title,
    description: page.seoDescription || summarize(page.body) || undefined,
    alternates: { canonical: `/${slug}` },
  };
}

export function StaticPageView({ page, crumb }: { page: PageDetail; crumb: string }) {
  return (
    <>
      <PageIntro title={page.title} crumbs={[{ label: "Home", href: "/" }, { label: crumb }]} />
      <Container className="py-12 lg:py-16">
        <MarkdownBody source={page.body} />
      </Container>
    </>
  );
}
