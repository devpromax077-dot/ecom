import "server-only";
import { connection } from "next/server";
import { Category, Collection, Product } from "@/server/models";
import type { ProductStatus } from "@/lib/catalog-rules";

/** Admin read models. Plain serialisable objects, so they can cross into Client Components. */

export type ProductRow = {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  status: ProductStatus;
  regularPrice: number;
  salePrice: number | null;
  stock: number;
  variantCount: number;
  image: string | null;
  updatedAt: string;
};

export type ProductFormValues = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  regularPrice: number;
  salePrice: number | null;
  images: string[];
  category: string | null;
  collections: string[];
  routineStep: string | null;
  ingredients: string[];
  benefits: string[];
  recommendedFor: string[];
  usage: string;
  variants: {
    sku: string;
    title: string;
    price: number;
    salePrice: number | null;
    stock: number;
    image: string | null;
  }[];
  stock: number;
  featured: boolean;
  bestseller: boolean;
  status: ProductStatus;
  seoTitle: string;
  seoDescription: string;
};

export type TaxonomyOption = { id: string; name: string };

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  order: number;
  productCount: number;
};
export type CollectionRow = { id: string; name: string; slug: string; kind: string; rule: string };

export type CategoryFormValues = {
  id: string;
  name: string;
  slug: string;
  order: number;
  image: string | null;
  seoTitle: string;
  seoDescription: string;
};

export type CollectionFormValues = {
  id: string;
  name: string;
  slug: string;
  kind: string;
  rule: string;
  image: string | null;
  description: string;
  seoTitle: string;
  seoDescription: string;
};

type VariantDoc = {
  sku: string;
  title: string;
  price: number;
  salePrice?: number | null;
  stock: number;
  image?: string | null;
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listProducts(filter: {
  status?: ProductStatus;
  q?: string;
}): Promise<ProductRow[]> {
  // Admin data is always read per request, never prerendered or cached.
  await connection();
  const query: Record<string, unknown> = {};
  if (filter.status) query.status = filter.status;
  const term = filter.q?.trim();
  if (term) {
    const pattern = new RegExp(escapeRegex(term.slice(0, 80)), "i");
    query.$or = [{ name: pattern }, { sku: pattern }, { slug: pattern }];
  }

  const products = await Product.find(query).sort({ updatedAt: -1 }).limit(200).lean();
  return products.map((product) => ({
    id: String(product._id),
    name: product.name,
    slug: product.slug,
    sku: product.sku ?? null,
    status: product.status,
    regularPrice: product.regularPrice,
    salePrice: product.salePrice ?? null,
    stock: product.variants?.length
      ? product.variants.reduce((sum: number, variant: VariantDoc) => sum + variant.stock, 0)
      : product.stock,
    variantCount: product.variants?.length ?? 0,
    image: product.images[0] ?? null,
    updatedAt: product.updatedAt.toISOString(),
  }));
}

export async function getProductForm(id: string): Promise<ProductFormValues | null> {
  // Admin data is always read per request, never prerendered or cached.
  await connection();
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  const product = await Product.findById(id).lean();
  if (!product) return null;
  return {
    id: String(product._id),
    name: product.name,
    slug: product.slug,
    sku: product.sku ?? "",
    shortDescription: product.shortDescription,
    description: product.description,
    regularPrice: product.regularPrice,
    salePrice: product.salePrice ?? null,
    images: product.images,
    category: product.category ? String(product.category) : null,
    collections: product.collections.map(String),
    routineStep: product.routineStep ?? null,
    ingredients: product.ingredients,
    benefits: product.benefits,
    // Products saved before this field existed do not have it.
    recommendedFor: product.recommendedFor ?? [],
    usage: product.usage,
    variants: product.variants.map((variant: VariantDoc) => ({
      sku: variant.sku,
      title: variant.title,
      price: variant.price,
      salePrice: variant.salePrice ?? null,
      stock: variant.stock,
      image: variant.image ?? null,
    })),
    stock: product.stock,
    featured: product.featured,
    bestseller: product.bestseller,
    status: product.status,
    seoTitle: product.seoTitle ?? "",
    seoDescription: product.seoDescription ?? "",
  };
}

export async function listCategoryOptions(): Promise<TaxonomyOption[]> {
  // Admin data is always read per request, never prerendered or cached.
  await connection();
  const categories = await Category.find().sort({ order: 1, name: 1 }).lean();
  return categories.map((category) => ({ id: String(category._id), name: category.name }));
}

export async function listCollectionOptions(): Promise<TaxonomyOption[]> {
  // Admin data is always read per request, never prerendered or cached.
  await connection();
  const collections = await Collection.find().sort({ name: 1 }).lean();
  return collections.map((collection) => ({ id: String(collection._id), name: collection.name }));
}

export async function listCategoryRows(): Promise<CategoryRow[]> {
  // Admin data is always read per request, never prerendered or cached.
  await connection();
  const categories = await Category.find().sort({ order: 1, name: 1 }).lean();
  const counts = await Product.aggregate<{ _id: unknown; count: number }>([
    { $match: { category: { $ne: null } } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);
  const countById = new Map(counts.map((row) => [String(row._id), row.count]));
  return categories.map((category) => ({
    id: String(category._id),
    name: category.name,
    slug: category.slug,
    order: category.order,
    productCount: countById.get(String(category._id)) ?? 0,
  }));
}

export async function getCategoryForm(id: string): Promise<CategoryFormValues | null> {
  // Admin data is always read per request, never prerendered or cached.
  await connection();
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  const category = await Category.findById(id).lean();
  if (!category) return null;
  return {
    id: String(category._id),
    name: category.name,
    slug: category.slug,
    order: category.order,
    image: category.image ?? null,
    seoTitle: category.seoTitle ?? "",
    seoDescription: category.seoDescription ?? "",
  };
}

export async function listCollectionRows(): Promise<CollectionRow[]> {
  // Admin data is always read per request, never prerendered or cached.
  await connection();
  const collections = await Collection.find().sort({ kind: 1, name: 1 }).lean();
  return collections.map((collection) => ({
    id: String(collection._id),
    name: collection.name,
    slug: collection.slug,
    kind: collection.kind,
    rule: collection.rule,
  }));
}

export async function getCollectionForm(id: string): Promise<CollectionFormValues | null> {
  // Admin data is always read per request, never prerendered or cached.
  await connection();
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  const collection = await Collection.findById(id).lean();
  if (!collection) return null;
  return {
    id: String(collection._id),
    name: collection.name,
    slug: collection.slug,
    kind: collection.kind,
    rule: collection.rule,
    image: collection.image ?? null,
    description: collection.description,
    seoTitle: collection.seoTitle ?? "",
    seoDescription: collection.seoDescription ?? "",
  };
}
