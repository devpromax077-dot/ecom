import Link from "next/link";
import { PostCardView } from "@/components/content/post-card";
import { getPublishedPosts } from "@/server/queries/content";

/** The three latest articles. Renders nothing when there are none. */
export async function ArticleTeasers() {
  const listing = await getPublishedPosts({ page: 1 });
  const posts = listing?.posts.slice(0, 3) ?? [];
  if (posts.length === 0) return null;
  return (
    <section aria-labelledby="articles-heading" className="bg-surface border-divider border-y">
      <div className="mx-auto max-w-[1760px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="articles-heading" className="text-h2">
            Articles and insights
          </h2>
          <Link href="/blog" className="text-primary font-semibold underline underline-offset-4">
            All articles
          </Link>
        </div>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <li key={post.id} className="relative">
              <PostCardView post={post} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
