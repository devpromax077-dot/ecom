import { existsSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  Coupon,
  PaymentSettings,
  Product,
  ShippingSettings,
  WebsiteSettings,
  Order,
} from "@/server/models";
import { seedSampleData } from "@/server/seed";
import { SAMPLE_BUNDLES, SAMPLE_PRODUCTS, sampleImagePath } from "@/server/seed/data";
import { isAllowedImageUrl } from "@/lib/catalog-rules";
import { placeOrder } from "@/server/services/orders";
import { connectTestDb, disconnectTestDb, resetTestDb } from "./db";

const contact = { name: "Ayesha Khan", phone: "03001234567", email: "ayesha@example.com" };
const address = { city: "Lahore", line1: "House 1, Street 2" };

beforeAll(async () => {
  await connectTestDb();
});

beforeEach(async () => {
  await resetTestDb();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe("sample seed", () => {
  it("creates the sample catalogue, settings and coupon on first run", async () => {
    const report = await seedSampleData();

    expect(report.products).toBe(SAMPLE_PRODUCTS.length);
    expect(report.bundles).toBe(SAMPLE_BUNDLES.length);
    expect(report.coupons).toBe(1);
    expect(report.settings).toBe(3);
    expect(await Product.countDocuments({ isSample: true })).toBe(SAMPLE_PRODUCTS.length + 1);
    expect(await Product.countDocuments({ status: "published" })).toBe(SAMPLE_PRODUCTS.length + 1);
  });

  it("is idempotent: a second run creates nothing", async () => {
    await seedSampleData();
    const second = await seedSampleData();

    expect(Object.values(second).every((count) => count === 0)).toBe(true);
    expect(await Product.countDocuments()).toBe(SAMPLE_PRODUCTS.length + 1);
    expect(await Coupon.countDocuments({ code: "WELCOME10" })).toBe(1);
    expect(await WebsiteSettings.countDocuments({ key: "default" })).toBe(1);
  });

  it("keeps admin edits when the seed runs again", async () => {
    await seedSampleData();
    await Product.updateOne({ slug: "niacinamide-serum" }, { $set: { regularPrice: 1999 } });

    await seedSampleData();

    expect((await Product.findOne({ slug: "niacinamide-serum" }).lean())?.regularPrice).toBe(1999);
  });

  it("creates settings singletons and a sample coupon marked as sample", async () => {
    await seedSampleData();

    expect((await ShippingSettings.findOne({ key: "default" }).lean())?.flatRate).toBe(250);
    expect((await PaymentSettings.findOne({ key: "default" }).lean())?.codEnabled).toBe(true);
    const coupon = await Coupon.findOne({ code: "WELCOME10" }).lean();
    expect(coupon?.isSample).toBe(true);
    expect(coupon?.active).toBe(true);
  });

  it("gives every sample product and bundle a placeholder image that exists on disk", async () => {
    await seedSampleData();

    const samples = await Product.find({ isSample: true }).lean();
    expect(samples).toHaveLength(SAMPLE_PRODUCTS.length + SAMPLE_BUNDLES.length);
    for (const product of samples) {
      expect(product.images).toEqual([sampleImagePath(product.slug)]);
      expect(isAllowedImageUrl(product.images[0] ?? "")).toBe(true);
      expect(existsSync(path.join(process.cwd(), "public", product.images[0] ?? ""))).toBe(true);
    }
  });

  it("adds placeholder images to sample products seeded before images existed, keeping admin edits", async () => {
    await seedSampleData();
    await Product.updateOne({ slug: "niacinamide-serum" }, { $set: { images: [] } });
    await Product.updateOne(
      { slug: "daily-gel-moisturiser" },
      { $set: { images: ["https://cdn.example.com/own-photo.jpg"] } },
    );

    await seedSampleData();

    expect((await Product.findOne({ slug: "niacinamide-serum" }).lean())?.images).toEqual([
      sampleImagePath("niacinamide-serum"),
    ]);
    expect((await Product.findOne({ slug: "daily-gel-moisturiser" }).lean())?.images).toEqual([
      "https://cdn.example.com/own-photo.jpg",
    ]);
  });

  it("links bundle components to the products they name", async () => {
    await seedSampleData();

    const bundle = await Product.findOne({ slug: "starter-trio" }).lean();
    const components = await Product.find({
      _id: { $in: bundle?.bundleItems.map((item: { product: unknown }) => item.product) ?? [] },
    }).lean();

    expect(bundle?.bundleItems).toHaveLength(3);
    expect(components.map((product) => product.slug).sort()).toEqual([
      "daily-gel-moisturiser",
      "gentle-foam-cleanser",
      "rose-hydrating-toner",
    ]);
    expect(bundle?.stock).toBe(0);
  });

  it("fills empty product sections on older sample products, keeping admin edits", async () => {
    await seedSampleData();
    const slug = SAMPLE_PRODUCTS[0]!.slug;
    await Product.collection.updateOne(
      { slug },
      {
        $set: { description: "My own words.", benefits: ["Mine"], usage: "" },
        $unset: { recommendedFor: "" },
      },
    );

    await seedSampleData();

    const product = await Product.findOne({ slug }).lean();
    expect(product?.description).toBe("My own words.");
    expect(product?.benefits).toEqual(["Mine"]);
    expect(product?.recommendedFor.length).toBeGreaterThan(0);
    expect(product?.usage).not.toBe("");
  });

  it("supports checkout for seeded products, variants and bundles", async () => {
    await seedSampleData();
    const serum = await Product.findOne({ slug: "lightweight-vitamin-serum" }).lean();
    const bundle = await Product.findOne({ slug: "starter-trio" }).lean();
    expect(serum).not.toBeNull();
    expect(bundle).not.toBeNull();

    const result = await placeOrder({
      idempotencyKey: "seed-checkout-1",
      userId: null,
      contact,
      address,
      lines: [
        { productId: String(serum?._id), variantSku: "SAMPLE-SER-001-30", quantity: 1 },
        { productId: String(bundle?._id), quantity: 1 },
      ],
      couponCode: "WELCOME10",
      now: new Date("2026-06-15T00:00:00Z"),
    });

    expect(result.subtotal).toBe(1400 + 2800);
    expect(result.discount).toBe(420);
    expect(await Order.countDocuments()).toBe(1);
    const updatedSerum = await Product.findOne({ slug: "lightweight-vitamin-serum" }).lean();
    expect(
      updatedSerum?.variants.find((v: { sku: string }) => v.sku === "SAMPLE-SER-001-30")?.stock,
    ).toBe(11);
  });
});
