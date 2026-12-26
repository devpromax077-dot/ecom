import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/server/db/connect";
import { AuditLog, BlogCategory, BlogPost, ContactMessage, Page } from "@/server/models";
import { normalizePkPhone } from "@/lib/phone";
import type { ContactInput, PageInput, PostInput } from "@/validation/content";
import { consumeRateLimit } from "./rate-limit";

export type ContentActor = { id: string; name: string };

export class ContentError extends Error {
  constructor(
    readonly code: "NOT_FOUND" | "SLUG_TAKEN" | "INVALID_CATEGORY" | "RATE_LIMITED",
    message: string,
    readonly fieldErrors: Record<string, string> = {},
    readonly retryAfterSeconds = 0,
  ) {
    super(message);
    this.name = "ContentError";
  }
}

async function audit(
  actor: ContentActor,
  action: string,
  target: string,
  meta: Record<string, unknown>,
) {
  await AuditLog.create({ actorId: actor.id, action, target, meta });
}

async function ensureSlugFree(slug: string, exceptId: string | null, model: "post" | "page") {
  await connectDb();
  const query = model === "post" ? BlogPost : Page;
  const existing = await query.findOne({ slug }).select("_id").lean();
  if (existing && String(existing._id) !== exceptId) {
    throw new ContentError("SLUG_TAKEN", "Another item already uses this web address.", {
      slug: "Another item already uses this web address. Choose a different one.",
    });
  }
}

/** Creates or updates a blog post. The first time a post is published, it gets its date. */
export async function savePost(
  id: string | null,
  input: PostInput,
  actor: ContentActor,
  now: Date = new Date(),
): Promise<{ id: string }> {
  await connectDb();
  await ensureSlugFree(input.slug, id, "post");

  if (input.categoryId) {
    const category = await BlogCategory.findById(input.categoryId).select("_id").lean();
    if (!category) {
      throw new ContentError("INVALID_CATEGORY", "Choose a category from the list.", {
        categoryId: "Choose a category from the list.",
      });
    }
  }

  if (id) {
    const current = await BlogPost.findById(id).lean();
    if (!current) throw new ContentError("NOT_FOUND", "That post no longer exists.");
    const publishedAt =
      input.status === "published" ? (current.publishedAt ?? now) : current.publishedAt;
    await BlogPost.updateOne(
      { _id: id },
      {
        $set: {
          title: input.title,
          slug: input.slug,
          excerpt: input.excerpt,
          body: input.body,
          category: input.categoryId ? new Types.ObjectId(input.categoryId) : null,
          status: input.status,
          publishedAt,
          seoTitle: input.seoTitle,
          seoDescription: input.seoDescription,
        },
      },
    );
    await audit(actor, "post.update", id, { slug: input.slug, status: input.status });
    return { id };
  }

  const created = await BlogPost.create({
    title: input.title,
    slug: input.slug,
    excerpt: input.excerpt,
    body: input.body,
    category: input.categoryId ? new Types.ObjectId(input.categoryId) : null,
    status: input.status,
    publishedAt: input.status === "published" ? now : null,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
  });
  await audit(actor, "post.create", String(created._id), {
    slug: input.slug,
    status: input.status,
  });
  return { id: String(created._id) };
}

/** Pages are edited, not created: each one is served from its own route. */
export async function savePage(id: string, input: PageInput, actor: ContentActor): Promise<void> {
  await connectDb();
  await ensureSlugFree(input.slug, id, "page");
  const current = await Page.findById(id).select("slug").lean();
  if (!current) throw new ContentError("NOT_FOUND", "That page no longer exists.");
  if (current.slug !== input.slug) {
    throw new ContentError("SLUG_TAKEN", "A page's web address cannot be changed.", {
      slug: "A page's web address is fixed by its route. Change the title and text instead.",
    });
  }
  await Page.updateOne(
    { _id: id },
    {
      $set: {
        title: input.title,
        body: input.body,
        published: input.published,
        isTemplate: input.isTemplate,
        seoTitle: input.seoTitle,
        seoDescription: input.seoDescription,
      },
    },
  );
  await audit(actor, "page.update", id, { slug: input.slug, published: input.published });
}

export async function setMessageStatus(
  id: string,
  status: "new" | "handled",
  actor: ContentActor,
): Promise<void> {
  await connectDb();
  const result = await ContactMessage.updateOne({ _id: id }, { $set: { status } });
  if (result.matchedCount === 0)
    throw new ContentError("NOT_FOUND", "That message no longer exists.");
  await audit(actor, "message.status", id, { status });
}

/** Stores a message from the contact form. Five messages per address per hour, to stop floods. */
export async function submitContactMessage(
  input: ContactInput,
  ip: string | null,
  now: Date = new Date(),
): Promise<void> {
  await connectDb();
  const limit = await consumeRateLimit(`contact:${ip ?? "unknown"}`, 5, 60 * 60, now);
  if (!limit.allowed) {
    throw new ContentError(
      "RATE_LIMITED",
      "You have sent several messages recently. Please try again later.",
      {},
      limit.retryAfterSeconds,
    );
  }
  await ContactMessage.create({
    name: input.name,
    email: input.email,
    phone: input.phone ? (normalizePkPhone(input.phone) ?? null) : null,
    message: input.message,
    ip,
  });
}
