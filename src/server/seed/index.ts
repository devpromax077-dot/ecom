import { seedContent } from "./content";
import {
  Category,
  Collection,
  Coupon,
  PaymentSettings,
  Product,
  ShippingSettings,
  WebsiteSettings,
} from "@/server/models";
import {
  SAMPLE_BUNDLES,
  SAMPLE_CATEGORIES,
  SAMPLE_COLLECTIONS,
  SAMPLE_COUPON,
  SAMPLE_PRODUCTS,
  SAMPLE_SETTINGS,
  sampleImagePath,
} from "./data";
import { BUNDLE_COPY, sampleCopy, type SampleCopy } from "./product-copy";

const OLD_DESCRIPTION =
  "Placeholder description for store setup. Replace with approved product copy.";

/**
 * Gives a sample product seeded before images existed its placeholder image. Only sample
 * products with no images are touched, so admin edits are never overwritten.
 */
async function backfillSampleImages(slug: string) {
  await Product.updateOne(
    { slug, isSample: true, images: { $size: 0 } },
    { $set: { images: [sampleImagePath(slug)] } },
  );
}

/**
 * Fills the product page sections of sample products seeded before those sections existed.
 * Each field is filled only while it is empty (or still the old placeholder), so admin edits stay.
 */
async function backfillSampleCopy(slug: string, copy: SampleCopy) {
  const sample = { slug, isSample: true };
  await Product.updateOne(
    { ...sample, $or: [{ description: "" }, { description: OLD_DESCRIPTION }] },
    { $set: { description: copy.description } },
  );
  for (const field of ["benefits", "recommendedFor", "ingredients"] as const) {
    await Product.updateOne(
      { ...sample, $or: [{ [field]: { $exists: false } }, { [field]: { $size: 0 } }] },
      { $set: { [field]: copy[field] } },
    );
  }
  await Product.updateOne(
    { ...sample, $or: [{ usage: { $exists: false } }, { usage: "" }] },
    { $set: { usage: copy.usage } },
  );
}

export type SeedReport = {
  categories: number;
  collections: number;
  products: number;
  bundles: number;
  coupons: number;
  settings: number;
  content: number;
};

/**
 * Inserts sample content that is not already present, matched by slug or code.
 * Safe to run repeatedly: existing documents are left untouched, so admin edits survive.
 */
export async function seedSampleData(): Promise<SeedReport> {
  const report: SeedReport = {
    categories: 0,
    collections: 0,
    products: 0,
    bundles: 0,
    coupons: 0,
    settings: 0,
    content: 0,
  };

  const categoryIds = new Map<string, unknown>();
  for (const category of SAMPLE_CATEGORIES) {
    const existing = await Category.findOne({ slug: category.slug }).lean();
    if (existing) {
      categoryIds.set(category.slug, existing._id);
      continue;
    }
    const created = await Category.create(category);
    categoryIds.set(category.slug, created._id);
    report.categories += 1;
  }

  const collectionIds = new Map<string, unknown>();
  for (const collection of SAMPLE_COLLECTIONS) {
    const existing = await Collection.findOne({ slug: collection.slug }).lean();
    if (existing) {
      collectionIds.set(collection.slug, existing._id);
      continue;
    }
    const created = await Collection.create({
      name: collection.name,
      slug: collection.slug,
      kind: collection.kind,
      rule: "manual",
      description: "",
    });
    collectionIds.set(collection.slug, created._id);
    report.collections += 1;
  }

  const productIds = new Map<string, unknown>();
  for (const product of SAMPLE_PRODUCTS) {
    const existing = await Product.findOne({ slug: product.slug }).lean();
    if (existing) {
      productIds.set(product.slug, existing._id);
      await backfillSampleImages(product.slug);
      await backfillSampleCopy(product.slug, sampleCopy(product));
      continue;
    }
    const created = await Product.create({
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      shortDescription: "Placeholder copy. Replace before launch.",
      ...sampleCopy(product),
      regularPrice: product.regularPrice,
      salePrice: product.salePrice ?? null,
      category: categoryIds.get(product.category),
      collections: product.collections.map((slug) => collectionIds.get(slug)),
      routineStep: product.routineStep,
      stock: product.stock,
      variants: product.variants ?? [],
      images: [sampleImagePath(product.slug)],
      featured: product.featured ?? false,
      bestseller: product.bestseller ?? false,
      status: "published",
      publishedAt: new Date(),
      isSample: true,
    });
    productIds.set(product.slug, created._id);
    report.products += 1;
  }

  for (const bundle of SAMPLE_BUNDLES) {
    const existing = await Product.findOne({ slug: bundle.slug }).lean();
    if (existing) {
      await backfillSampleImages(bundle.slug);
      await backfillSampleCopy(bundle.slug, BUNDLE_COPY);
      continue;
    }
    const bundleItems = bundle.components.map((component) => {
      const product = productIds.get(component.slug);
      if (!product)
        throw new Error(`Bundle ${bundle.slug} references unknown product ${component.slug}`);
      return { product, quantity: component.quantity };
    });
    await Product.create({
      name: bundle.name,
      slug: bundle.slug,
      sku: bundle.sku,
      shortDescription: "Placeholder bundle. Replace before launch.",
      ...BUNDLE_COPY,
      regularPrice: bundle.regularPrice,
      salePrice: bundle.salePrice,
      category: categoryIds.get(bundle.category),
      collections: bundle.collections.map((slug) => collectionIds.get(slug)),
      bundleItems,
      stock: 0,
      images: [sampleImagePath(bundle.slug)],
      status: "published",
      publishedAt: new Date(),
      isSample: true,
    });
    report.bundles += 1;
  }

  const coupon = await Coupon.updateOne(
    { code: SAMPLE_COUPON.code },
    { $setOnInsert: SAMPLE_COUPON },
    { upsert: true },
  );
  report.coupons += coupon.upsertedCount;

  const settings = [
    await WebsiteSettings.updateOne(
      { key: "default" },
      { $setOnInsert: { key: "default", ...SAMPLE_SETTINGS.website } },
      { upsert: true },
    ),
    await ShippingSettings.updateOne(
      { key: "default" },
      { $setOnInsert: { key: "default", ...SAMPLE_SETTINGS.shipping } },
      { upsert: true },
    ),
    await PaymentSettings.updateOne(
      { key: "default" },
      { $setOnInsert: { key: "default", ...SAMPLE_SETTINGS.payment } },
      { upsert: true },
    ),
  ];
  report.settings = settings.reduce((sum, result) => sum + result.upsertedCount, 0);
  const content = await seedContent();
  report.content = content.categories + content.posts + content.pages;

  return report;
}
