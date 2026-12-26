import Link from "next/link";
import type { PostCard } from "@/server/queries/content-data";

const dateFormat = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "long",
  timeZone: "Asia/Karachi",
});

export function formatPostDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export function PostCardView({ post }: { post: PostCard }) {
  return (
    <article className="border-line rounded-card group hover:border-primary flex h-full flex-col gap-3 border bg-white p-6 transition-colors">
      {post.category ? (
        <p className="text-primary text-xs font-semibold tracking-wider uppercase">
          {post.category.name}
        </p>
      ) : null}
      <h2 className="text-ink font-display text-2xl leading-tight">
        <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0 hover:underline">
          {post.title}
        </Link>
      </h2>
      {post.excerpt ? <p className="text-muted leading-relaxed">{post.excerpt}</p> : null}
      <p className="text-muted mt-auto pt-2 text-sm">
        {formatPostDate(post.publishedAt)} · {post.readMinutes} min read
      </p>
    </article>
  );
}
