import type { Metadata } from "next";
import { PageIntro } from "@/components/store/page-intro";
import { Container } from "@/components/ui/container";
import { MarkdownBody } from "./markdown-body";
import { FaqList } from "./faq-list";
import { HelpAside } from "./help-aside";
import type { PageDetail } from "@/server/queries/content-data";
import { splitSections, summarize } from "@/lib/markdown-lite";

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

const layout = "grid items-start gap-6 py-10 lg:grid-cols-[1.6fr_1fr] lg:gap-8 lg:py-14";

export function StaticPageView({ page }: { page: PageDetail }) {
  return (
    <>
      <PageIntro title={page.title} />
      <Container className={layout}>
        <div className="rounded-card bg-white p-6 shadow-sm sm:p-10">
          <MarkdownBody source={page.body} />
        </div>
        <HelpAside />
      </Container>
    </>
  );
}

/** A page whose "## " headings are questions. Without any, it reads like other content pages. */
export function FaqPageView({ page }: { page: PageDetail }) {
  const { intro, sections } = splitSections(page.body);
  if (sections.length === 0) return <StaticPageView page={page} />;
  return (
    <>
      <PageIntro title={page.title} />
      <Container className={layout}>
        <div className="grid gap-6">
          {intro ? <MarkdownBody source={intro} /> : null}
          <FaqList
            name="faq"
            heading="h2"
            items={sections.map((section) => ({
              question: section.title,
              answer: <MarkdownBody source={section.body} />,
            }))}
          />
        </div>
        <HelpAside />
      </Container>
    </>
  );
}
