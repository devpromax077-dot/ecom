import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import * as data from "./storefront-data";

/**
 * Cached storefront reads. Everything is tagged "catalog", and admin saves call
 * updateTag("catalog"), so an edit shows on the storefront at once. Scripts that change data
 * outside the admin (the seed, for example) take effect within a minute.
 *
 * Search is deliberately not cached: its terms are unbounded, and caching each one would
 * fill the cache with entries nobody reads again.
 */

export async function getHome() {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");
  return data.findHome();
}

export async function getListing(query: data.ListingQuery) {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");
  return data.findListing(query);
}

export async function getProduct(slug: string) {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");
  return data.findProductDetail(slug);
}

export async function getCollection(slug: string) {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");
  return data.findCollection(slug);
}

export async function getCollections(kinds: string[]) {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");
  return data.listCollections(kinds);
}

export async function getCategories() {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");
  return data.findCategories();
}

export async function getSitemapEntries() {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  return data.findSitemapEntries();
}

/** Uncached on purpose: see the note at the top of this file. */
export async function searchListing(query: data.ListingQuery): Promise<data.ListingResult> {
  await connection();
  return data.findListing(query);
}
