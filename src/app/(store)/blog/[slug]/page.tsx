import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/store/page-intro";
import { JsonLd } from "@/components/store/json-ld";
import { Container } from "@/components/ui/container";
import { MarkdownBody } from "@/components/content/markdown-body";
import { PostCardView, formatPostDate } from "@/components/content/post-card";
import type { Crumb } from "@/components/store/breadcrumbs";
import { getPublishedPost, getRelatedPosts } from "@/server/queries/content";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";
import { site } from "@/content/site";

/**
 * Unpublished or unknown articles show the not-found page with a noindex tag. The HTTP status stays
 * 200 because Cache Components sends the shell first.
 */
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: "Article not found", robots: { index: false } };
  return {
    title: post.seoTitle ?? post.title,
    description: (post.seoDescription ?? post.excerpt) || undefined,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.seoTitle ?? post.title,
      publishedTime: post.publishedAt,
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();
  const related = await getRelatedPosts(post.id, post.categoryId);

  const crumbs: Crumb[] = [
    { label: "Home", href: "/" },
    { label: "Blog", href: "/blog" },
  ];
  const breadcrumbItems = [
    { name: "Home", path: "/" },
    { name: "Blog", path: "/blog" },
  ];
  if (post.category) {
    crumbs.push({ label: post.category.name, href: `/blog/category/${post.category.slug}` });
    breadcrumbItems.push({
      name: post.category.name,
      path: `/blog/category/${post.category.slug}`,
    });
  }
  crumbs.push({ label: post.title });
  breadcrumbItems.push({ name: post.title, path: `/blog/${post.slug}` });

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: (post.seoDescription ?? post.excerpt) || undefined,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`),
          publisher: { "@type": "Organization", name: site.name },
        }}
      />
      <JsonLd data={breadcrumbJsonLd(breadcrumbItems)} />
      <PageIntro title={post.title} text={post.excerpt || undefined} crumbs={crumbs} />
      <Container className="py-12 lg:py-16">
        <p className="text-muted text-sm">
          {formatPostDate(post.publishedAt)} · {post.readMinutes} min read
        </p>
        <div className="mt-8">
          <MarkdownBody source={post.body} />
        </div>
      </Container>
      {related.length > 0 ? (
        <section className="bg-surface border-divider border-t py-16">
          <Container>
            <h2 className="text-h2 mb-8">Keep reading</h2>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <li key={item.id} className="relative">
                  <PostCardView post={item} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}
    </>
  );
}
