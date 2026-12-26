import "server-only";
import { connection } from "next/server";
import { Types } from "mongoose";
import { connectDb } from "@/server/db/connect";
import { BlogCategory, BlogPost, ContactMessage, Page } from "@/server/models";

/** Admin content reads. Always per request, never cached, so the editors see the latest saves. */

export type PostRow = {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "published";
  categoryName: string | null;
  publishedAt: string | null;
  updatedAt: string;
};

export type PostFormValues = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  categoryId: string;
  status: "draft" | "published";
  seoTitle: string;
  seoDescription: string;
  publishedAt: string | null;
};

export type PageRow = {
  id: string;
  title: string;
  slug: string;
  published: boolean;
  isTemplate: boolean;
  updatedAt: string;
};

export type PageFormValues = {
  id: string;
  title: string;
  slug: string;
  body: string;
  published: boolean;
  isTemplate: boolean;
  seoTitle: string;
  seoDescription: string;
};

export type MessageRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  status: "new" | "handled";
  createdAt: string;
};

const ID_PATTERN = /^[a-f0-9]{24}$/i;

export async function listPostRows(): Promise<PostRow[]> {
  await connection();
  await connectDb();
  const posts = await BlogPost.find().sort({ updatedAt: -1 }).populate("category", "name").lean();
  return posts.map((post) => ({
    id: post._id.toString(),
    title: post.title,
    slug: post.slug,
    status: post.status,
    categoryName:
      post.category && typeof post.category === "object" && "name" in post.category
        ? (post.category as { name: string }).name
        : null,
    publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
    updatedAt: post.updatedAt.toISOString(),
  }));
}

export async function getPostForm(id: string): Promise<PostFormValues | null> {
  await connection();
  if (!ID_PATTERN.test(id)) return null;
  await connectDb();
  const post = await BlogPost.findById(id).lean();
  if (!post) return null;
  return {
    id: post._id.toString(),
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt ?? "",
    body: post.body ?? "",
    categoryId: post.category ? post.category.toString() : "",
    status: post.status,
    seoTitle: post.seoTitle ?? "",
    seoDescription: post.seoDescription ?? "",
    publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
  };
}

export async function listBlogCategoryOptions(): Promise<{ id: string; name: string }[]> {
  await connection();
  await connectDb();
  const categories = await BlogCategory.find().sort({ name: 1 }).lean();
  return categories.map((category) => ({ id: category._id.toString(), name: category.name }));
}

export async function listPageRows(): Promise<PageRow[]> {
  await connection();
  await connectDb();
  const pages = await Page.find().sort({ title: 1 }).lean();
  return pages.map((page) => ({
    id: page._id.toString(),
    title: page.title,
    slug: page.slug,
    published: page.published,
    isTemplate: page.isTemplate,
    updatedAt: page.updatedAt.toISOString(),
  }));
}

export async function getPageForm(id: string): Promise<PageFormValues | null> {
  await connection();
  if (!ID_PATTERN.test(id) || !Types.ObjectId.isValid(id)) return null;
  await connectDb();
  const page = await Page.findById(id).lean();
  if (!page) return null;
  return {
    id: page._id.toString(),
    title: page.title,
    slug: page.slug,
    body: page.body ?? "",
    published: page.published,
    isTemplate: page.isTemplate,
    seoTitle: page.seoTitle ?? "",
    seoDescription: page.seoDescription ?? "",
  };
}

export async function listMessageRows(): Promise<MessageRow[]> {
  await connection();
  await connectDb();
  const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(200).lean();
  return messages.map((message) => ({
    id: message._id.toString(),
    name: message.name,
    email: message.email,
    phone: message.phone ?? null,
    message: message.message,
    status: message.status,
    createdAt: message.createdAt.toISOString(),
  }));
}
