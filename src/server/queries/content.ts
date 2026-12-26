import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import * as data from "./content-data";

/**
 * Cached blog and content reads, tagged "content". Admin saves call updateTag("content"), so an
 * edit shows on the storefront at once.
 */

export async function getPublishedPosts(options: { categorySlug?: string; page?: number }) {
  "use cache";
  cacheTag("content");
  cacheLife("minutes");
  return data.readPublishedPosts(options);
}

export async function getPublishedPost(slug: string) {
  "use cache";
  cacheTag("content");
  cacheLife("minutes");
  return data.readPublishedPost(slug);
}

export async function getRelatedPosts(postId: string, categoryId: string | null) {
  "use cache";
  cacheTag("content");
  cacheLife("minutes");
  return data.readRelatedPosts(postId, categoryId);
}

export async function getBlogCategories() {
  "use cache";
  cacheTag("content");
  cacheLife("minutes");
  return data.readBlogCategories();
}

export async function getPublishedPage(slug: string) {
  "use cache";
  cacheTag("content");
  cacheLife("minutes");
  return data.readPublishedPage(slug);
}

export async function getContentSitemap() {
  "use cache";
  cacheTag("content");
  cacheLife("hours");
  return data.readContentSitemap();
}
