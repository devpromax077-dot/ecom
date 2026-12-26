import Link from "next/link";
import { PostCardView } from "./post-card";
import { getBlogCategories, getPublishedPosts } from "@/server/queries/content";

/** Category filter, post cards and pagination. Used by the blog index and each category. */
export async function PostListing({ categorySlug, page }: { categorySlug?: string; page: number }) {
  const listing = await getPublishedPosts({ categorySlug, page });
  const categories = await getBlogCategories();
  const basePath = categorySlug ? `/blog/category/${categorySlug}` : "/blog";

  return (
    <div className="grid gap-10">
      {categories.length > 0 ? (
        <nav aria-label="Blog categories">
          <ul className="flex flex-wrap gap-2">
            <CategoryChip href="/blog" label="All articles" active={!categorySlug} />
            {categories.map((category) => (
              <CategoryChip
                key={category.slug}
                href={`/blog/category/${category.slug}`}
                label={`${category.name} (${category.count})`}
                active={categorySlug === category.slug}
              />
            ))}
          </ul>
        </nav>
      ) : null}

      {!listing || listing.posts.length === 0 ? (
        <div className="border-line rounded-card border bg-white p-10 text-center">
          <p className="text-ink font-semibold">No articles here yet.</p>
          <p className="text-muted mt-2">Check back soon, or browse the shop in the meantime.</p>
        </div>
      ) : (
        <>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listing.posts.map((post) => (
              <li key={post.id} className="relative">
                <PostCardView post={post} />
              </li>
            ))}
          </ul>
          {listing.pages > 1 ? (
            <nav aria-label="Pages" className="flex items-center justify-between text-sm">
              <p className="text-muted">
                Page {listing.page} of {listing.pages}
              </p>
              <div className="flex gap-4">
                {listing.page > 1 ? (
                  <Link
                    href={
                      listing.page - 1 === 1 ? basePath : `${basePath}?page=${listing.page - 1}`
                    }
                    className="text-primary font-semibold underline underline-offset-4"
                  >
                    Newer articles
                  </Link>
                ) : null}
                {listing.page < listing.pages ? (
                  <Link
                    href={`${basePath}?page=${listing.page + 1}`}
                    className="text-primary font-semibold underline underline-offset-4"
                  >
                    Older articles
                  </Link>
                ) : null}
              </div>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}

function CategoryChip({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`rounded-control inline-flex min-h-11 items-center border px-4 text-sm font-semibold ${
          active
            ? "border-primary bg-petal text-ink"
            : "border-line text-ink hover:border-primary bg-white"
        }`}
      >
        {label}
      </Link>
    </li>
  );
}

/** Reads the ?page= value. Anything that is not a whole number above 1 means the first page. */
export function parsePageParam(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number(raw);
  return Number.isInteger(page) && page > 1 ? page : 1;
}
