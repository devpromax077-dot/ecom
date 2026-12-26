import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { BlogCategory, BlogPost, ContactMessage, Page } from "@/server/models";
import {
  POSTS_PER_PAGE,
  readBlogCategories,
  readContentSitemap,
  readPublishedPage,
  readPublishedPost,
  readPublishedPosts,
  readRelatedPosts,
} from "@/server/queries/content-data";
import { ContentError, savePage, savePost, submitContactMessage } from "@/server/services/content";
import type { PageInput, PostInput } from "@/validation/content";
import { connectTestDb, disconnectTestDb, resetTestDb } from "./db";

const actor = { id: "admin-1", name: "Store owner" };
const t0 = new Date("2026-06-01T00:00:00Z");
const t1 = new Date("2026-06-10T00:00:00Z");
const t2 = new Date("2026-06-20T00:00:00Z");

function postInput(overrides: Partial<PostInput> = {}): PostInput {
  return {
    title: "A useful article",
    slug: "a-useful-article",
    excerpt: "Short summary",
    body: "Paragraph one.\n\nParagraph two.",
    categoryId: null,
    status: "draft",
    seoTitle: null,
    seoDescription: null,
    ...overrides,
  };
}

function pageInput(overrides: Partial<PageInput> = {}): PageInput {
  return {
    title: "Privacy policy",
    slug: "privacy-policy",
    body: "We keep your details safe.",
    published: false,
    isTemplate: true,
    seoTitle: null,
    seoDescription: null,
    ...overrides,
  };
}

async function errorOf(promise: Promise<unknown>): Promise<ContentError> {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ContentError);
  return error as ContentError;
}

beforeAll(async () => {
  await connectTestDb();
});

beforeEach(async () => {
  await resetTestDb();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe("published content reads", () => {
  it("hides drafts from lists, detail pages and the sitemap", async () => {
    const category = await BlogCategory.create({ name: "Skin basics", slug: "skin-basics" });
    await BlogPost.create({
      title: "Live post",
      slug: "live-post",
      body: "Body",
      category: category._id,
      status: "published",
      publishedAt: t0,
    });
    await BlogPost.create({
      title: "Draft post",
      slug: "draft-post",
      body: "Body",
      category: category._id,
      status: "draft",
    });

    const listing = await readPublishedPosts({});
    expect(listing?.posts.map((post) => post.slug)).toEqual(["live-post"]);
    expect(await readPublishedPost("draft-post")).toBeNull();
    expect((await readPublishedPost("live-post"))?.title).toBe("Live post");
    expect((await readContentSitemap()).posts.map((post) => post.slug)).toEqual(["live-post"]);
  });

  it("returns null for an unknown category and an empty listing for a known empty one", async () => {
    await BlogCategory.create({ name: "Ingredients", slug: "ingredients" });
    expect(await readPublishedPosts({ categorySlug: "missing" })).toBeNull();
    const empty = await readPublishedPosts({ categorySlug: "ingredients" });
    expect(empty?.posts).toEqual([]);
    expect(empty?.category?.name).toBe("Ingredients");
  });

  it("omits categories that have no published posts from the filter list", async () => {
    const live = await BlogCategory.create({ name: "Skin basics", slug: "skin-basics" });
    await BlogCategory.create({ name: "Ingredients", slug: "ingredients" });
    await BlogPost.create({
      title: "Live",
      slug: "live",
      body: "Body",
      category: live._id,
      status: "published",
      publishedAt: t0,
    });
    const categories = await readBlogCategories();
    expect(categories).toEqual([{ name: "Skin basics", slug: "skin-basics", count: 1 }]);
  });

  it("paginates and clamps an out-of-range page to the last one", async () => {
    const category = await BlogCategory.create({ name: "Skin basics", slug: "skin-basics" });
    for (let i = 0; i < POSTS_PER_PAGE + 1; i++) {
      await BlogPost.create({
        title: `Post ${i}`,
        slug: `post-${i}`,
        body: "Body",
        category: category._id,
        status: "published",
        publishedAt: new Date(t0.getTime() + i * 1000),
      });
    }
    const last = await readPublishedPosts({ page: 99 });
    expect(last?.page).toBe(2);
    expect(last?.pages).toBe(2);
    expect(last?.posts).toHaveLength(1);
    expect(last?.posts[0]?.slug).toBe("post-0");
  });

  it("returns related posts without the post itself, same category first", async () => {
    const basics = await BlogCategory.create({ name: "Skin basics", slug: "skin-basics" });
    const other = await BlogCategory.create({ name: "Ingredients", slug: "ingredients" });
    const make = (slug: string, category: unknown, at: Date) =>
      BlogPost.create({
        title: slug,
        slug,
        body: "Body",
        category,
        status: "published",
        publishedAt: at,
      });
    const current = await make("current", basics._id, t0);
    await make("same-one", basics._id, t1);
    await make("other-one", other._id, t2);

    const related = await readRelatedPosts(String(current._id), String(basics._id));
    expect(related.map((post) => post.slug)).toEqual(["same-one", "other-one"]);
    expect(related.some((post) => post.id === String(current._id))).toBe(false);
  });

  it("serves only published pages", async () => {
    await Page.create({ title: "Draft", slug: "terms", body: "x", published: false });
    await Page.create({ title: "About", slug: "about", body: "x", published: true });
    expect(await readPublishedPage("terms")).toBeNull();
    expect((await readPublishedPage("about"))?.title).toBe("About");
    expect((await readContentSitemap()).pages.map((page) => page.slug)).toEqual(["about"]);
  });
});

describe("content writes", () => {
  it("rejects a slug that another post already uses", async () => {
    await savePost(null, postInput(), actor);
    const error = await errorOf(savePost(null, postInput({ title: "Another" }), actor));
    expect(error.code).toBe("SLUG_TAKEN");
  });

  it("sets publishedAt on the first publish and keeps it on later publishes", async () => {
    const { id } = await savePost(null, postInput(), actor);
    expect((await BlogPost.findById(id).lean())?.publishedAt).toBeNull();

    await savePost(id, postInput({ status: "published" }), actor, t1);
    expect((await BlogPost.findById(id).lean())?.publishedAt?.toISOString()).toBe(t1.toISOString());

    await savePost(id, postInput({ status: "draft" }), actor, t2);
    await savePost(id, postInput({ status: "published" }), actor, t2);
    expect((await BlogPost.findById(id).lean())?.publishedAt?.toISOString()).toBe(t1.toISOString());
  });

  it("rejects a category that does not exist", async () => {
    const error = await errorOf(
      savePost(null, postInput({ categoryId: "64b000000000000000000000" }), actor),
    );
    expect(error.code).toBe("INVALID_CATEGORY");
  });

  it("keeps a page's web address fixed while its text can change", async () => {
    await Page.create({ title: "Privacy", slug: "privacy-policy", body: "old", published: false });
    const page = await Page.findOne({ slug: "privacy-policy" }).lean();
    const id = String(page?._id);

    await savePage(id, pageInput({ body: "new text", published: true }), actor);
    const updated = await Page.findById(id).lean();
    expect(updated?.body).toBe("new text");
    expect(updated?.published).toBe(true);

    const error = await errorOf(savePage(id, pageInput({ slug: "other" }), actor));
    expect(error.code).toBe("SLUG_TAKEN");
  });
});

describe("contact messages", () => {
  const message = {
    name: "Ayesha Khan",
    email: "ayesha@example.com",
    phone: "03001234567",
    message: "Is this safe for sensitive skin?",
    website: null,
  };

  it("stores the normalised phone number and the sender address", async () => {
    await submitContactMessage(message, "203.0.113.7", t0);
    const stored = await ContactMessage.findOne({ email: "ayesha@example.com" }).lean();
    expect(stored?.phone).toBe("+923001234567");
    expect(stored?.ip).toBe("203.0.113.7");
    expect(stored?.status).toBe("new");
  });

  it("allows five messages per address per hour, then blocks until the window ends", async () => {
    for (let i = 0; i < 5; i++) {
      await submitContactMessage(message, "198.51.100.9", t0);
    }
    const error = await errorOf(submitContactMessage(message, "198.51.100.9", t0));
    expect(error.code).toBe("RATE_LIMITED");
    expect(error.retryAfterSeconds).toBeGreaterThan(0);

    const later = new Date(t0.getTime() + 61 * 60 * 1000);
    await expect(submitContactMessage(message, "198.51.100.9", later)).resolves.toBeUndefined();
  });

  it("counts each address separately", async () => {
    for (let i = 0; i < 5; i++) {
      await submitContactMessage(message, "192.0.2.1", t0);
    }
    await expect(submitContactMessage(message, "192.0.2.2", t0)).resolves.toBeUndefined();
  });
});
