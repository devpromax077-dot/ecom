import "server-only";
import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import { publishProblems, slugify, type ProductStatus } from "@/lib/catalog-rules";
import { AuditLog, Category, Collection, Product } from "@/server/models";
import type { CategoryInput, CollectionInput, ProductInput } from "@/validation/catalog";

export type CatalogErrorCode =
  "NOT_FOUND" | "SKU_TAKEN" | "INVALID_REFERENCE" | "NOT_PUBLISHABLE" | "CONFLICT";

/** Business-rule failure. `fieldErrors` keys match form field names, e.g. `variants.1.sku`. */
export class CatalogError extends Error {
  constructor(
    readonly code: CatalogErrorCode,
    message: string,
    readonly fieldErrors: Record<string, string> = {},
    readonly problems: string[] = [],
  ) {
    super(message);
    this.name = "CatalogError";
  }
}

function isDuplicateKey(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;
}

async function uniqueSlug(
  base: string,
  isTaken: (slug: string) => Promise<boolean>,
): Promise<string> {
  const root = base || `item-${randomBytes(3).toString("hex")}`;
  for (let attempt = 1; attempt <= 50; attempt++) {
    const candidate = attempt === 1 ? root : `${root}-${attempt}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  throw new CatalogError(
    "CONFLICT",
    "Could not find a free web address. Choose a slug and try again.",
  );
}

async function audit(
  actorId: string,
  action: string,
  target: unknown,
  meta: Record<string, unknown>,
) {
  await AuditLog.create({ actorId, action, target: String(target), meta });
}

function objectIds(ids: readonly string[]): Types.ObjectId[] {
  return ids.map((id) => new Types.ObjectId(id));
}

async function assertReferences(input: ProductInput) {
  const fieldErrors: Record<string, string> = {};
  if (input.category && !(await Category.exists({ _id: input.category }))) {
    fieldErrors.category = "That category no longer exists.";
  }
  const collectionIds = [...new Set(input.collections)];
  if (collectionIds.length > 0) {
    const found = await Collection.countDocuments({ _id: { $in: objectIds(collectionIds) } });
    if (found !== collectionIds.length)
      fieldErrors.collections = "One of the collections no longer exists.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    throw new CatalogError(
      "INVALID_REFERENCE",
      "Check the selected category and collections.",
      fieldErrors,
    );
  }
}

/** SKUs are unique across products and their variants, so orders can find one line item by SKU. */
async function assertSkusAvailable(input: ProductInput, exceptId?: Types.ObjectId) {
  const wanted = [input.sku, ...input.variants.map((variant) => variant.sku)].filter(
    (sku): sku is string => Boolean(sku),
  );
  if (wanted.length === 0) return;

  const clashes = await Product.find(
    {
      _id: exceptId ? { $ne: exceptId } : { $exists: true },
      $or: [{ sku: { $in: wanted } }, { "variants.sku": { $in: wanted } }],
    },
    { sku: 1, "variants.sku": 1 },
  ).lean();
  if (clashes.length === 0) return;

  const taken = new Set<string>();
  for (const clash of clashes) {
    if (clash.sku) taken.add(clash.sku);
    for (const variant of clash.variants ?? []) taken.add(variant.sku);
  }

  const fieldErrors: Record<string, string> = {};
  if (input.sku && taken.has(input.sku))
    fieldErrors.sku = "This SKU is already used by another product.";
  input.variants.forEach((variant, index) => {
    if (taken.has(variant.sku))
      fieldErrors[`variants.${index}.sku`] = "This SKU is already in use.";
  });
  throw new CatalogError("SKU_TAKEN", "A SKU in this product is already in use.", fieldErrors);
}

function assertPublishable(product: {
  name: string;
  images: readonly string[];
  regularPrice: number;
  variants: readonly { title: string; price: number }[];
}) {
  const problems = publishProblems(product);
  if (problems.length > 0) {
    throw new CatalogError(
      "NOT_PUBLISHABLE",
      "This product is not ready to publish.",
      {},
      problems,
    );
  }
}

function productFields(input: ProductInput) {
  const hasVariants = input.variants.length > 0;
  return {
    name: input.name,
    sku: input.sku || null,
    shortDescription: input.shortDescription,
    description: input.description,
    regularPrice: input.regularPrice,
    salePrice: input.salePrice,
    images: input.images,
    category: input.category ? new Types.ObjectId(input.category) : null,
    collections: objectIds(input.collections),
    routineStep: input.routineStep,
    ingredients: input.ingredients,
    benefits: input.benefits,
    recommendedFor: input.recommendedFor,
    usage: input.usage,
    variants: input.variants.map((variant) => ({
      sku: variant.sku,
      title: variant.title,
      price: variant.price,
      salePrice: variant.salePrice,
      stock: variant.stock,
      image: variant.image,
    })),
    // With variants, stock lives on each variant, so the product-level count is unused.
    stock: hasVariants ? 0 : input.stock,
    featured: input.featured,
    bestseller: input.bestseller,
    seoTitle: input.seoTitle || null,
    seoDescription: input.seoDescription || null,
  };
}

export async function createProduct(
  input: ProductInput,
  actorId: string,
): Promise<{ id: string; slug: string }> {
  await assertReferences(input);
  await assertSkusAvailable(input);
  if (input.status === "published") assertPublishable(input);

  const slug = await uniqueSlug(input.slug || slugify(input.name), async (candidate) =>
    Boolean(await Product.exists({ slug: candidate })),
  );
  try {
    const product = await Product.create({
      ...productFields(input),
      slug,
      status: input.status,
      publishedAt: input.status === "published" ? new Date() : null,
    });
    await audit(actorId, "product.create", product._id, { status: input.status });
    return { id: String(product._id), slug };
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw new CatalogError("CONFLICT", "That web address or SKU was just taken. Try again.");
    }
    throw error;
  }
}

export async function updateProduct(
  id: string,
  input: ProductInput,
  actorId: string,
): Promise<void> {
  const existing = await Product.findById(id);
  if (!existing) throw new CatalogError("NOT_FOUND", "Product not found.");

  await assertReferences(input);
  await assertSkusAvailable(input, existing._id);
  if (input.status === "published") assertPublishable(input);

  const base = input.slug ? slugify(input.slug) : existing.slug;
  const slug =
    base === existing.slug
      ? existing.slug
      : await uniqueSlug(base, async (candidate) =>
          Boolean(await Product.exists({ slug: candidate, _id: { $ne: existing._id } })),
        );

  existing.set({
    ...productFields(input),
    slug,
    status: input.status as ProductStatus,
    publishedAt:
      input.status === "published" ? (existing.publishedAt ?? new Date()) : existing.publishedAt,
  });
  try {
    await existing.save();
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw new CatalogError("CONFLICT", "That web address or SKU was just taken. Try again.");
    }
    throw error;
  }
  await audit(actorId, "product.update", id, { status: input.status });
}

export async function setProductStatus(
  id: string,
  status: ProductStatus,
  actorId: string,
): Promise<void> {
  const product = await Product.findById(id);
  if (!product) throw new CatalogError("NOT_FOUND", "Product not found.");
  if (status === "published") assertPublishable(product);

  const previous = product.status;
  product.status = status;
  if (status === "published" && !product.publishedAt) product.publishedAt = new Date();
  await product.save();
  await audit(actorId, "product.status", id, { from: previous, to: status });
}

async function categorySlugTaken(slug: string, exceptId?: Types.ObjectId) {
  return Boolean(await Category.exists({ slug, ...(exceptId ? { _id: { $ne: exceptId } } : {}) }));
}

export async function createCategory(input: CategoryInput, actorId: string): Promise<string> {
  const slug = await uniqueSlug(input.slug || slugify(input.name), (c) => categorySlugTaken(c));
  const category = await Category.create({
    name: input.name,
    slug,
    order: input.order,
    image: input.image,
    seoTitle: input.seoTitle || null,
    seoDescription: input.seoDescription || null,
  });
  await audit(actorId, "category.create", category._id, {});
  return String(category._id);
}

export async function updateCategory(
  id: string,
  input: CategoryInput,
  actorId: string,
): Promise<void> {
  const category = await Category.findById(id);
  if (!category) throw new CatalogError("NOT_FOUND", "Category not found.");
  const base = input.slug ? slugify(input.slug) : category.slug;
  const slug =
    base === category.slug
      ? category.slug
      : await uniqueSlug(base, (c) => categorySlugTaken(c, category._id));
  category.set({
    name: input.name,
    slug,
    order: input.order,
    image: input.image,
    seoTitle: input.seoTitle || null,
    seoDescription: input.seoDescription || null,
  });
  await category.save();
  await audit(actorId, "category.update", id, {});
}

async function collectionSlugTaken(slug: string, exceptId?: Types.ObjectId) {
  return Boolean(
    await Collection.exists({ slug, ...(exceptId ? { _id: { $ne: exceptId } } : {}) }),
  );
}

export async function createCollection(input: CollectionInput, actorId: string): Promise<string> {
  const slug = await uniqueSlug(input.slug || slugify(input.name), (c) => collectionSlugTaken(c));
  const collection = await Collection.create({
    name: input.name,
    slug,
    kind: input.kind,
    rule: input.rule,
    image: input.image,
    description: input.description,
    seoTitle: input.seoTitle || null,
    seoDescription: input.seoDescription || null,
  });
  await audit(actorId, "collection.create", collection._id, { kind: input.kind });
  return String(collection._id);
}

export async function updateCollection(
  id: string,
  input: CollectionInput,
  actorId: string,
): Promise<void> {
  const collection = await Collection.findById(id);
  if (!collection) throw new CatalogError("NOT_FOUND", "Collection not found.");
  const base = input.slug ? slugify(input.slug) : collection.slug;
  const slug =
    base === collection.slug
      ? collection.slug
      : await uniqueSlug(base, (c) => collectionSlugTaken(c, collection._id));
  collection.set({
    name: input.name,
    slug,
    kind: input.kind,
    rule: input.rule,
    image: input.image,
    description: input.description,
    seoTitle: input.seoTitle || null,
    seoDescription: input.seoDescription || null,
  });
  await collection.save();
  await audit(actorId, "collection.update", id, { kind: input.kind });
}
