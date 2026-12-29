import "server-only";
import type { PipelineStage, Types } from "mongoose";
import { connectDb } from "@/server/db/connect";
import { Banner, Category, Collection, Product } from "@/server/models";
import type { RoutineStep } from "@/lib/catalog-rules";
import { effectiveUnitPrice } from "@/lib/pricing";
import {
  PAGE_SIZE,
  priceBounds,
  stockStatus,
  type PriceBand,
  type SortValue,
  type StockStatus,
} from "@/lib/storefront-rules";

/**
 * Storefront reads. Every function connects first (the storefront has no auth step to
 * open the connection) and returns plain, serialisable objects, so the cached wrappers
 * in storefront.ts can store them. Only published products are ever returned.
 */

export type ProductCard = {
  id: string;
  slug: string;
  name: string;
  image: string | null;
  routineStep: RoutineStep | null;
  price: number;
  compareAt: number | null;
  fromPrice: boolean;
  available: number;
  stock: StockStatus;
  isBundle: boolean;
  bestseller: boolean;
  featured: boolean;
};

export type ListingQuery = {
  sort: SortValue;
  page: number;
  pageSize?: number;
  collectionSlug?: string | null;
  categorySlug?: string | null;
  bestsellers?: boolean;
  topSelling?: boolean;
  featured?: boolean;
  search?: string;
  step?: RoutineStep | null;
  band?: PriceBand | null;
  inStock?: boolean;
};

export type ListingResult = {
  items: ProductCard[];
  total: number;
  page: number;
  pageCount: number;
};

export type ProductVariant = {
  sku: string;
  title: string;
  price: number;
  compareAt: number | null;
  available: number;
  stock: StockStatus;
  image: string | null;
};

export type ProductDetail = {
  id: string;
  slug: string;
  name: string;
  sku: string | null;
  shortDescription: string;
  description: string;
  images: string[];
  routineStep: RoutineStep | null;
  ingredients: string[];
  benefits: string[];
  recommendedFor: string[];
  usage: string;
  price: number;
  compareAt: number | null;
  fromPrice: boolean;
  available: number;
  stock: StockStatus;
  isBundle: boolean;
  bestseller: boolean;
  variants: ProductVariant[];
  category: { name: string; slug: string } | null;
  collections: { name: string; slug: string; kind: string }[];
  components: { name: string; slug: string; image: string | null; quantity: number }[];
  seoTitle: string | null;
  seoDescription: string | null;
};

export type CollectionSummary = {
  id: string;
  name: string;
  slug: string;
  kind: string;
  description: string;
  seoTitle: string | null;
  seoDescription: string | null;
  image: string | null;
  productCount: number;
};

export type Campaign = {
  eyebrow: string;
  headline: string;
  body: string;
  linkLabel: string;
  linkHref: string | null;
  image: string | null;
};

export type HomeData = {
  /** Every live product, featured ones first. */
  products: ProductCard[];
  productCount: number;
  featured: ProductCard[];
  bestsellers: ProductCard[];
  types: CollectionSummary[];
  concerns: CollectionSummary[];
  campaign: Campaign | null;
};

type Stocked = { stock: number; variants?: { stock: number }[] };

/** Sub-document shapes, spelled out because lean results do not carry them. */
type VariantLean = {
  sku: string;
  title: string;
  price: number;
  salePrice?: number | null;
  stock: number;
  image?: string | null;
};
type BundleItemLean = { product: Types.ObjectId; quantity: number };

/** Sellable units: the sum of variant stock when variants exist, otherwise the product stock. */
function availableOf(doc: Stocked): number {
  return doc.variants?.length
    ? doc.variants.reduce((sum, variant) => sum + variant.stock, 0)
    : doc.stock;
}

/** A bundle is only as available as its scarcest component, counted in whole bundles. */
function bundleAvailable(items: { quantity: number; available: number | null }[]): number {
  if (items.length === 0 || items.some((item) => item.available === null)) return 0;
  return Math.min(...items.map((item) => Math.floor((item.available ?? 0) / item.quantity)));
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

type RawCard = {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  images: string[];
  routineStep: RoutineStep | null;
  regularPrice: number;
  displayPrice: number;
  available: number;
  isBundle: boolean;
  hasVariants: boolean;
  bestseller: boolean;
  featured: boolean;
  bundleItems: { product: Types.ObjectId; quantity: number }[];
};

type FacetResult = { items: RawCard[]; total: { count: number }[] };

const SORT_STAGE: Record<SortValue, Record<string, 1 | -1>> = {
  featured: { featured: -1, publishedAt: -1, _id: -1 },
  newest: { publishedAt: -1, _id: -1 },
  "best-selling": { soldCount: -1, publishedAt: -1, _id: -1 },
  "price-asc": { displayPrice: 1, _id: 1 },
  "price-desc": { displayPrice: -1, _id: -1 },
};

/**
 * Price and stock are derived in the pipeline, so filters and sorts see the price a shopper
 * pays: the cheapest variant when variants exist, otherwise the sale or regular price.
 */
const DERIVED_FIELDS = {
  displayPrice: {
    $cond: [
      { $gt: [{ $size: "$variants" }, 0] },
      {
        $min: {
          $map: {
            input: "$variants",
            as: "variant",
            in: { $ifNull: ["$$variant.salePrice", "$$variant.price"] },
          },
        },
      },
      { $ifNull: ["$salePrice", "$regularPrice"] },
    ],
  },
  available: {
    $cond: [{ $gt: [{ $size: "$variants" }, 0] }, { $sum: "$variants.stock" }, "$stock"],
  },
  isBundle: { $gt: [{ $size: "$bundleItems" }, 0] },
  hasVariants: { $gt: [{ $size: "$variants" }, 0] },
};

async function buildMatch(query: ListingQuery): Promise<Record<string, unknown> | null> {
  const clauses: Record<string, unknown>[] = [{ status: "published" }];

  if (query.collectionSlug) {
    const collection = await Collection.findOne({ slug: query.collectionSlug })
      .select("_id")
      .lean();
    if (!collection) return null;
    clauses.push({ collections: collection._id });
  }

  if (query.categorySlug) {
    const category = await Category.findOne({ slug: query.categorySlug }).select("_id").lean();
    if (!category) return null;
    clauses.push({ category: category._id });
  }

  if (query.bestsellers) clauses.push({ bestseller: true });
  if (query.featured) clauses.push({ featured: true });
  if (query.topSelling) clauses.push({ $or: [{ soldCount: { $gt: 0 } }, { bestseller: true }] });
  if (query.step) clauses.push({ routineStep: query.step });

  const term = query.search?.trim().slice(0, 80);
  if (term) {
    const pattern = new RegExp(escapeRegex(term), "i");
    clauses.push({ $or: [{ name: pattern }, { shortDescription: pattern }, { sku: pattern }] });
  }

  return { $and: clauses };
}

async function bundleAvailability(rows: RawCard[]): Promise<Map<string, number>> {
  const result = new Map<string, number>();
  const bundles = rows.filter((row) => row.isBundle);
  if (bundles.length === 0) return result;

  const componentIds = [
    ...new Set(bundles.flatMap((bundle) => bundle.bundleItems.map((item) => String(item.product)))),
  ];
  const components = await Product.find({ _id: { $in: componentIds }, status: "published" })
    .select("stock variants")
    .lean();
  const availableById = new Map(components.map((c) => [String(c._id), availableOf(c)]));

  for (const bundle of bundles) {
    result.set(
      String(bundle._id),
      bundleAvailable(
        bundle.bundleItems.map((item) => ({
          quantity: item.quantity,
          available: availableById.get(String(item.product)) ?? null,
        })),
      ),
    );
  }
  return result;
}

function toCard(row: RawCard, bundleAvail: Map<string, number>): ProductCard {
  const available = row.isBundle ? (bundleAvail.get(String(row._id)) ?? 0) : row.available;
  return {
    id: String(row._id),
    slug: row.slug,
    name: row.name,
    image: row.images[0] ?? null,
    routineStep: row.routineStep ?? null,
    price: row.displayPrice,
    // With variants, the lowest price and the regular price can belong to different sizes, so
    // comparing them would show a saving nobody gets. The product page compares per variant.
    compareAt: !row.hasVariants && row.regularPrice > row.displayPrice ? row.regularPrice : null,
    fromPrice: row.hasVariants,
    available,
    stock: stockStatus(available),
    isBundle: row.isBundle,
    bestseller: row.bestseller,
    featured: row.featured,
  };
}

/** Published products for a listing, with filters, sort and pagination done in one pipeline. */
export async function findListing(query: ListingQuery): Promise<ListingResult> {
  await connectDb();
  const pageSize = Math.min(Math.max(query.pageSize ?? PAGE_SIZE, 1), 24);
  const page = Math.max(query.page, 1);

  const match = await buildMatch(query);
  if (!match) return { items: [], total: 0, page, pageCount: 1 };

  const post: Record<string, unknown>[] = [];
  const bounds = priceBounds(query.band ?? null);
  if (bounds.min !== null || bounds.max !== null) {
    post.push({
      displayPrice: {
        ...(bounds.min !== null ? { $gte: bounds.min } : {}),
        ...(bounds.max !== null ? { $lte: bounds.max } : {}),
      },
    });
  }
  // Bundles are left out of the in-stock filter: their availability depends on components,
  // which a database filter cannot see. They still show their stock on each card.
  if (query.inStock) post.push({ isBundle: false, available: { $gt: 0 } });

  const pipeline: PipelineStage[] = [
    { $match: match },
    { $addFields: DERIVED_FIELDS },
    ...(post.length ? [{ $match: { $and: post } } as PipelineStage] : []),
    {
      $facet: {
        items: [
          { $sort: SORT_STAGE[query.sort] },
          { $skip: (page - 1) * pageSize },
          { $limit: pageSize },
          {
            $project: {
              name: 1,
              slug: 1,
              images: 1,
              routineStep: 1,
              regularPrice: 1,
              displayPrice: 1,
              available: 1,
              isBundle: 1,
              hasVariants: 1,
              bestseller: 1,
              featured: 1,
              bundleItems: 1,
            },
          },
        ],
        total: [{ $count: "count" }],
      },
    },
  ];

  const [facet] = await Product.aggregate<FacetResult>(pipeline);
  const rows = facet?.items ?? [];
  const total = facet?.total[0]?.count ?? 0;
  const bundleAvail = await bundleAvailability(rows);

  return {
    items: rows.map((row) => toCard(row, bundleAvail)),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function findProductDetail(slug: string): Promise<ProductDetail | null> {
  await connectDb();
  const product = await Product.findOne({ slug, status: "published" }).lean();
  if (!product) return null;

  const [category, collections] = await Promise.all([
    product.category
      ? Category.findById(product.category).select("name slug").lean()
      : Promise.resolve(null),
    Collection.find({ _id: { $in: product.collections } })
      .select("name slug kind")
      .sort({ name: 1 })
      .lean(),
  ]);

  const componentDocs = product.bundleItems.length
    ? await Product.find({
        _id: { $in: product.bundleItems.map((item: BundleItemLean) => item.product) },
        status: "published",
      })
        .select("name slug images stock variants")
        .lean()
    : [];
  const componentById = new Map(componentDocs.map((doc) => [String(doc._id), doc]));

  const hasVariants = product.variants.length > 0;
  const isBundle = product.bundleItems.length > 0;

  const variants: ProductVariant[] = product.variants.map((variant: VariantLean) => {
    const price = effectiveUnitPrice(variant.price, variant.salePrice);
    return {
      sku: variant.sku,
      title: variant.title,
      price,
      compareAt: price < variant.price ? variant.price : null,
      available: variant.stock,
      stock: stockStatus(variant.stock),
      image: variant.image ?? null,
    };
  });

  const price = hasVariants
    ? Math.min(...variants.map((variant) => variant.price))
    : effectiveUnitPrice(product.regularPrice, product.salePrice);

  const available = isBundle
    ? bundleAvailable(
        product.bundleItems.map((item: BundleItemLean) => {
          const doc = componentById.get(String(item.product));
          return { quantity: item.quantity, available: doc ? availableOf(doc) : null };
        }),
      )
    : availableOf(product);

  const components = product.bundleItems.flatMap((item: BundleItemLean) => {
    const doc = componentById.get(String(item.product));
    if (!doc) return [];
    return [
      {
        name: doc.name,
        slug: doc.slug,
        image: doc.images[0] ?? null,
        quantity: item.quantity,
      },
    ];
  });

  return {
    id: String(product._id),
    slug: product.slug,
    name: product.name,
    sku: product.sku ?? null,
    shortDescription: product.shortDescription,
    description: product.description,
    images: product.images,
    routineStep: product.routineStep ?? null,
    ingredients: product.ingredients,
    benefits: product.benefits,
    // Products saved before this field existed do not have it.
    recommendedFor: product.recommendedFor ?? [],
    usage: product.usage,
    price,
    compareAt: !hasVariants && product.regularPrice > price ? product.regularPrice : null,
    fromPrice: hasVariants,
    available,
    stock: stockStatus(available),
    isBundle,
    bestseller: product.bestseller,
    variants,
    category: category ? { name: category.name, slug: category.slug } : null,
    collections: collections.map((collection) => ({
      name: collection.name,
      slug: collection.slug,
      kind: collection.kind,
    })),
    components,
    seoTitle: product.seoTitle ?? null,
    seoDescription: product.seoDescription ?? null,
  };
}

export async function findCollection(slug: string): Promise<CollectionSummary | null> {
  await connectDb();
  const collection = await Collection.findOne({ slug }).lean();
  if (!collection) return null;
  const productCount = await Product.countDocuments({
    status: "published",
    collections: collection._id,
  });
  return {
    id: String(collection._id),
    name: collection.name,
    slug: collection.slug,
    kind: collection.kind,
    description: collection.description,
    seoTitle: collection.seoTitle ?? null,
    seoDescription: collection.seoDescription ?? null,
    image: collection.image ?? null,
    productCount,
  };
}

/** Collections of the given kinds, with live product counts and a tile image from their best product. */
export async function listCollections(kinds: string[]): Promise<CollectionSummary[]> {
  await connectDb();
  const collections = await Collection.find({ kind: { $in: kinds } })
    .sort({ name: 1 })
    .lean();
  if (collections.length === 0) return [];

  const stats = await Product.aggregate<{
    _id: Types.ObjectId;
    count: number;
    image: string | null;
  }>([
    { $match: { status: "published", collections: { $in: collections.map((c) => c._id) } } },
    { $sort: { featured: -1, publishedAt: -1, _id: -1 } },
    { $unwind: "$collections" },
    {
      $group: {
        _id: "$collections",
        count: { $sum: 1 },
        image: { $first: { $arrayElemAt: ["$images", 0] } },
      },
    },
  ]);
  const statsById = new Map(stats.map((stat) => [String(stat._id), stat]));

  return collections.map((collection) => {
    const stat = statsById.get(String(collection._id));
    return {
      id: String(collection._id),
      name: collection.name,
      slug: collection.slug,
      kind: collection.kind,
      description: collection.description,
      seoTitle: collection.seoTitle ?? null,
      seoDescription: collection.seoDescription ?? null,
      image: collection.image ?? stat?.image ?? null,
      productCount: stat?.count ?? 0,
    };
  });
}

export async function findCategories(): Promise<{ name: string; slug: string }[]> {
  await connectDb();
  const categories = await Category.find().sort({ order: 1, name: 1 }).select("name slug").lean();
  return categories.map((category) => ({ name: category.name, slug: category.slug }));
}

export async function findCampaign(now: Date): Promise<Campaign | null> {
  await connectDb();
  const banner = await Banner.findOne({
    placement: "home-campaign",
    active: true,
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: null }, { endsAt: { $gt: now } }] },
    ],
  })
    .sort({ order: 1 })
    .lean();
  if (!banner) return null;
  return {
    eyebrow: banner.eyebrow,
    headline: banner.headline,
    body: banner.body,
    linkLabel: banner.linkLabel,
    linkHref: banner.linkHref ?? null,
    image: banner.desktopImage ?? null,
  };
}

/** The time is read here, inside the cached scope, so banner schedules apply within a minute. */
export async function findHome(): Promise<HomeData> {
  const [all, featured, bestsellers, types, concerns, campaign] = await Promise.all([
    findListing({ sort: "featured", page: 1, pageSize: 6 }),
    findListing({ sort: "featured", page: 1, pageSize: 4, featured: true }),
    findListing({ sort: "best-selling", page: 1, pageSize: 4, bestsellers: true }),
    listCollections(["type"]),
    listCollections(["concern"]),
    findCampaign(new Date()),
  ]);
  return {
    products: all.items,
    productCount: all.total,
    featured: featured.items,
    bestsellers: bestsellers.items,
    types,
    concerns,
    campaign,
  };
}

export async function findSitemapEntries(): Promise<{
  products: { slug: string; updatedAt: string }[];
  collections: { slug: string; updatedAt: string }[];
}> {
  await connectDb();
  const [products, collections] = await Promise.all([
    Product.find({ status: "published" }).select("slug updatedAt").lean(),
    Collection.find().select("slug updatedAt").lean(),
  ]);
  const toEntry = (doc: { slug: string; updatedAt: Date }) => ({
    slug: doc.slug,
    updatedAt: doc.updatedAt.toISOString(),
  });
  return { products: products.map(toEntry), collections: collections.map(toEntry) };
}
