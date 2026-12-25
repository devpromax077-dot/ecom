import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Banner, Collection, Product } from "@/server/models";
import { seedSampleData } from "@/server/seed";
import { SAMPLE_PRODUCTS, type SampleProduct } from "@/server/seed/data";
import {
  findCampaign,
  findHome,
  findListing,
  findProductDetail,
  findSitemapEntries,
  listCollections,
} from "@/server/queries/storefront-data";
import { connectTestDb, disconnectTestDb, resetTestDb } from "./db";

/** The lowest price a shopper pays: cheapest variant when variants exist, else sale or regular. */
function displayPrice(product: SampleProduct): number {
  if (product.variants?.length) {
    return Math.min(...product.variants.map((variant) => variant.salePrice ?? variant.price));
  }
  return product.salePrice ?? product.regularPrice;
}

beforeAll(async () => {
  await connectTestDb();
});

beforeEach(async () => {
  await resetTestDb();
  await seedSampleData();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe("storefront listings", () => {
  it("lists only published products", async () => {
    await Product.create({
      name: "Unreleased Serum",
      slug: "unreleased-serum",
      sku: "DRAFT-001",
      regularPrice: 1500,
      status: "draft",
    });

    const result = await findListing({ sort: "newest", page: 1, pageSize: 24 });

    expect(result.total).toBe(SAMPLE_PRODUCTS.length + 1);
    expect(result.items.map((item) => item.slug)).not.toContain("unreleased-serum");
  });

  it("filters by collection and returns nothing for an unknown collection", async () => {
    const serums = SAMPLE_PRODUCTS.filter((product) => product.collections.includes("serums"));

    const inSerums = await findListing({ sort: "featured", page: 1, collectionSlug: "serums" });
    const unknown = await findListing({ sort: "featured", page: 1, collectionSlug: "no-such" });

    expect(inSerums.total).toBe(serums.length);
    expect(unknown).toEqual({ items: [], total: 0, page: 1, pageCount: 1 });
  });

  it("filters by price band using the price the shopper pays", async () => {
    const expected = SAMPLE_PRODUCTS.filter((product) => displayPrice(product) <= 999).length;

    const result = await findListing({
      sort: "price-asc",
      page: 1,
      pageSize: 24,
      band: "under-1000",
    });

    expect(result.total).toBe(expected);
    expect(result.items.every((item) => item.price <= 999)).toBe(true);
  });

  it("sorts by price in both directions across every page", async () => {
    const ascending: number[] = [];
    const descending: number[] = [];
    for (let page = 1; ; page += 1) {
      const result = await findListing({ sort: "price-asc", page, pageSize: 5 });
      ascending.push(...result.items.map((item) => item.price));
      if (page >= result.pageCount) break;
    }
    for (let page = 1; ; page += 1) {
      const result = await findListing({ sort: "price-desc", page, pageSize: 5 });
      descending.push(...result.items.map((item) => item.price));
      if (page >= result.pageCount) break;
    }

    expect(ascending).toEqual([...ascending].sort((a, b) => a - b));
    expect(descending).toEqual([...descending].sort((a, b) => b - a));
    expect(ascending).toHaveLength(SAMPLE_PRODUCTS.length + 1);
  });

  it("paginates without repeating products", async () => {
    const first = await findListing({ sort: "newest", page: 1, pageSize: 4 });
    const second = await findListing({ sort: "newest", page: 2, pageSize: 4 });

    expect(first.pageCount).toBe(Math.ceil((SAMPLE_PRODUCTS.length + 1) / 4));
    expect(second.page).toBe(2);
    const firstIds = new Set(first.items.map((item) => item.id));
    expect(second.items.some((item) => firstIds.has(item.id))).toBe(false);
  });

  it("hides out-of-stock products when only in-stock items are wanted", async () => {
    await Product.updateOne({ slug: "niacinamide-serum" }, { $set: { stock: 0 } });

    const result = await findListing({ sort: "featured", page: 1, pageSize: 24, inStock: true });

    expect(result.items.map((item) => item.slug)).not.toContain("niacinamide-serum");
    expect(result.items.every((item) => item.stock !== "out")).toBe(true);
  });

  it("searches names and SKUs, and treats regex characters as plain text", async () => {
    const byName = await findListing({ sort: "featured", page: 1, search: "niacinamide" });
    const bySku = await findListing({ sort: "featured", page: 1, search: "SAMPLE-SER-002" });
    const literal = await findListing({ sort: "featured", page: 1, search: "(" });

    expect(byName.items.map((item) => item.slug)).toEqual(["niacinamide-serum"]);
    expect(bySku.items.map((item) => item.slug)).toEqual(["niacinamide-serum"]);
    expect(literal.total).toBe(0);
  });

  it("returns the bestsellers flag and the top-selling fallback", async () => {
    const bestsellers = await findListing({ sort: "featured", page: 1, bestsellers: true });
    await Product.updateOne({ slug: "lightweight-vitamin-serum" }, { $set: { soldCount: 50 } });
    const topSelling = await findListing({ sort: "best-selling", page: 1, topSelling: true });

    expect(bestsellers.items.every((item) => item.bestseller)).toBe(true);
    expect(topSelling.items[0]?.slug).toBe("lightweight-vitamin-serum");
    expect(topSelling.total).toBeGreaterThanOrEqual(bestsellers.total);
  });
});

describe("bundle and variant availability", () => {
  it("counts a bundle as only as available as its scarcest component", async () => {
    await Product.updateOne({ slug: "gentle-foam-cleanser" }, { $set: { stock: 10 } });
    await Product.updateOne({ slug: "rose-hydrating-toner" }, { $set: { stock: 3 } });
    await Product.updateOne({ slug: "daily-gel-moisturiser" }, { $set: { stock: 7 } });

    const bundle = await findProductDetail("starter-trio");

    expect(bundle?.isBundle).toBe(true);
    expect(bundle?.available).toBe(3);
    expect(bundle?.stock).toBe("low");
    expect(bundle?.components.map((component) => component.slug).sort()).toEqual([
      "daily-gel-moisturiser",
      "gentle-foam-cleanser",
      "rose-hydrating-toner",
    ]);
  });

  it("shows a bundle as sold out when a component is missing or unpublished", async () => {
    await Product.updateOne({ slug: "rose-hydrating-toner" }, { $set: { status: "archived" } });

    const bundle = await findProductDetail("starter-trio");

    expect(bundle?.available).toBe(0);
    expect(bundle?.stock).toBe("out");
  });

  it("prices a variant product from its selectable variants", async () => {
    const serum = await findProductDetail("lightweight-vitamin-serum");
    const sample = SAMPLE_PRODUCTS.find((product) => product.slug === "lightweight-vitamin-serum");

    expect(serum?.fromPrice).toBe(true);
    expect(serum?.variants.length).toBe(sample?.variants?.length ?? 0);
    expect(serum?.price).toBe(
      Math.min(...(serum?.variants.map((variant) => variant.price) ?? [0])),
    );
    expect(
      serum?.variants.every(
        (variant) => variant.compareAt === null || variant.compareAt > variant.price,
      ),
    ).toBe(true);
  });
});

describe("product pages", () => {
  it("returns a published product with its category, collections and images", async () => {
    const product = await findProductDetail("gentle-foam-cleanser");

    expect(product).not.toBeNull();
    expect(product?.category?.slug).toBe("skin-care");
    expect(product?.collections.map((collection) => collection.slug)).toEqual(["face-wash"]);
    expect(product?.images).toEqual(["/samples/gentle-foam-cleanser.webp"]);
    expect(product?.compareAt).toBe(1200);
    expect(product?.price).toBe(990);
  });

  it("hides drafts and unknown slugs", async () => {
    await Product.create({
      name: "Draft Toner",
      slug: "draft-toner",
      sku: "DRAFT-002",
      regularPrice: 900,
      status: "draft",
    });

    expect(await findProductDetail("draft-toner")).toBeNull();
    expect(await findProductDetail("no-such-product")).toBeNull();
  });
});

describe("home, collections and sitemap", () => {
  it("builds the home sections from published data", async () => {
    const home = await findHome();

    expect(home.featured.length).toBeGreaterThan(0);
    expect(home.featured.length).toBeLessThanOrEqual(4);
    expect(home.bestsellers.length).toBeGreaterThan(0);
    expect(home.types.map((collection) => collection.slug)).toContain("serums");
    expect(home.concerns.map((collection) => collection.slug)).toContain("acne-care");
    expect(home.campaign).toBeNull();
  });

  it("counts live products per collection and picks a tile image", async () => {
    const [serums] = await listCollections(["type"]).then((list) =>
      list.filter((collection) => collection.slug === "serums"),
    );

    expect(serums?.productCount).toBe(
      SAMPLE_PRODUCTS.filter((product) => product.collections.includes("serums")).length,
    );
    expect(serums?.image).toMatch(/^\/samples\/.+\.webp$/);
  });

  it("returns only published products and every collection for the sitemap", async () => {
    await Product.create({
      name: "Hidden Mask",
      slug: "hidden-mask",
      sku: "DRAFT-003",
      regularPrice: 1000,
      status: "draft",
    });

    const entries = await findSitemapEntries();

    expect(entries.products.map((entry) => entry.slug)).not.toContain("hidden-mask");
    expect(entries.products).toHaveLength(SAMPLE_PRODUCTS.length + 1);
    expect(entries.collections.length).toBe(await Collection.countDocuments());
  });

  it("shows a campaign only inside its schedule", async () => {
    const now = new Date();
    await Banner.create({
      placement: "home-campaign",
      headline: "Expired offer",
      endsAt: new Date(now.getTime() - 60_000),
      active: true,
    });
    expect(await findCampaign(now)).toBeNull();

    await Banner.create({
      placement: "home-campaign",
      headline: "Current offer",
      eyebrow: "This week",
      linkLabel: "Shop now",
      linkHref: "/shop",
      startsAt: new Date(now.getTime() - 60_000),
      endsAt: new Date(now.getTime() + 60_000),
      active: true,
    });
    const campaign = await findCampaign(now);

    expect(campaign?.headline).toBe("Current offer");
    expect(campaign?.linkHref).toBe("/shop");
  });
});
