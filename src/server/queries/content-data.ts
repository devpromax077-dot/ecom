import "server-only";
import { connectDb } from "@/server/db/connect";
import { BlogCategory, BlogPost, Page } from "@/server/models";
import { readingMinutes } from "@/lib/markdown-lite";

/**
 * Plain reads for the blog and content pages. Only published material is ever returned here:
 * drafts never reach a shopper, whichever route asks for them.
 */

export const POSTS_PER_PAGE = 9;

export type PostCard = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  cover: string | null;
  publishedAt: string;
  readMinutes: number;
  category: { name: string; slug: string } | null;
};

export type PostDetail = PostCard & {
  body: string;
  categoryId: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: string;
};

export type BlogCategorySummary = { name: string; slug: string; count: number };

export type PageDetail = {
  title: string;
  body: string;
  isTemplate: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: string;
};

type PostLean = {
  _id: { toString(): string };
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  cover: string | null;
  category: { _id: { toString(): string }; name: string; slug: string } | null;
  publishedAt: Date;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: Date;
};

function toCard(post: PostLean): PostCard {
  return {
    id: post._id.toString(),
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    cover: post.cover,
    publishedAt: post.publishedAt.toISOString(),
    readMinutes: readingMinutes(post.body),
    category: post.category ? { name: post.category.name, slug: post.category.slug } : null,
  };
}

async function categoryBySlug(slug: string) {
  await connectDb();
  return BlogCategory.findOne({ slug }).lean();
}

export async function readPublishedPosts(options: {
  categorySlug?: string;
  page?: number;
}): Promise<{
  posts: PostCard[];
  page: number;
  pages: number;
  category: { name: string; slug: string } | null;
} | null> {
  await connectDb();
  let categoryId: unknown;
  let category: { name: string; slug: string } | null = null;
  if (options.categorySlug) {
    const found = await categoryBySlug(options.categorySlug);
    if (!found) return null;
    categoryId = found._id;
    category = { name: found.name, slug: found.slug };
  }

  const query: Record<string, unknown> = { status: "published" };
  if (categoryId) query.category = categoryId;
  const total = await BlogPost.countDocuments(query);
  const pages = Math.max(1, Math.ceil(total / POSTS_PER_PAGE));
  const page = Math.min(Math.max(1, Math.floor(options.page ?? 1)), pages);

  const posts = (await BlogPost.find(query)
    .sort({ publishedAt: -1 })
    .skip((page - 1) * POSTS_PER_PAGE)
    .limit(POSTS_PER_PAGE)
    .populate("category", "name slug")
    .lean()) as unknown as PostLean[];

  return { posts: posts.map(toCard), page, pages, category };
}

export async function readPublishedPost(slug: string): Promise<PostDetail | null> {
  await connectDb();
  const post = (await BlogPost.findOne({ slug, status: "published" })
    .populate("category", "name slug")
    .lean()) as unknown as (PostLean & { category: PostLean["category"] }) | null;
  if (!post) return null;
  return {
    ...toCard(post),
    body: post.body,
    categoryId: post.category ? post.category._id.toString() : null,
    seoTitle: post.seoTitle,
    seoDescription: post.seoDescription,
    updatedAt: post.updatedAt.toISOString(),
  };
}

/** Other published posts: same category first, then the latest, never the post itself. */
export async function readRelatedPosts(
  postId: string,
  categoryId: string | null,
  limit = 3,
): Promise<PostCard[]> {
  await connectDb();
  const base = { status: "published", _id: { $ne: postId } };
  const sameCategory = categoryId
    ? ((await BlogPost.find({ ...base, category: categoryId })
        .sort({ publishedAt: -1 })
        .limit(limit)
        .populate("category", "name slug")
        .lean()) as unknown as PostLean[])
    : [];
  const picked = new Set(sameCategory.map((post) => post._id.toString()));
  const latest =
    sameCategory.length < limit
      ? ((await BlogPost.find({ ...base, _id: { $nin: [postId, ...picked] } })
          .sort({ publishedAt: -1 })
          .limit(limit - sameCategory.length)
          .populate("category", "name slug")
          .lean()) as unknown as PostLean[])
      : [];
  return [...sameCategory, ...latest].map(toCard);
}

export async function readBlogCategories(): Promise<BlogCategorySummary[]> {
  await connectDb();
  const categories = await BlogCategory.find().sort({ name: 1 }).lean();
  const counts = await BlogPost.aggregate<{ _id: unknown; count: number }>([
    { $match: { status: "published", category: { $ne: null } } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);
  const byId = new Map(counts.map((row) => [String(row._id), row.count]));
  return categories
    .map((category) => ({
      name: category.name,
      slug: category.slug,
      count: byId.get(String(category._id)) ?? 0,
    }))
    .filter((category) => category.count > 0);
}

export async function readPublishedPage(slug: string): Promise<PageDetail | null> {
  await connectDb();
  const page = await Page.findOne({ slug, published: true }).lean();
  if (!page) return null;
  return {
    title: page.title,
    body: page.body,
    isTemplate: page.isTemplate,
    seoTitle: page.seoTitle ?? null,
    seoDescription: page.seoDescription ?? null,
    updatedAt: page.updatedAt.toISOString(),
  };
}

/** Everything the sitemap needs from the content: published posts, the categories in use, and pages. */
export async function readContentSitemap(): Promise<{
  posts: { slug: string; updatedAt: string }[];
  categories: { slug: string; updatedAt: string }[];
  pages: { slug: string; updatedAt: string }[];
}> {
  await connectDb();
  const posts = await BlogPost.find({ status: "published" }).select("slug updatedAt").lean();
  const categories = await BlogCategory.find().select("slug updatedAt").lean();
  const pages = await Page.find({ published: true }).select("slug updatedAt").lean();
  const stamp = (rows: { slug: string; updatedAt: Date }[]) =>
    rows.map((row) => ({ slug: row.slug, updatedAt: row.updatedAt.toISOString() }));
  return {
    posts: stamp(posts),
    categories: stamp(categories),
    pages: stamp(pages),
  };
}
