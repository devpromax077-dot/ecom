import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { getContentSitemap } from "@/server/queries/content";
import { getSitemapEntries } from "@/server/queries/storefront";

const STATIC_PATHS = [
  "/",
  "/shop",
  "/skin-care",
  "/hair-care",
  "/collections",
  "/best-sellers",
  "/top-selling",
  "/new-arrivals",
  "/blog",
  "/contact",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ products, collections }, content] = await Promise.all([
    getSitemapEntries(),
    getContentSitemap(),
  ]);
  return [
    ...STATIC_PATHS.map((path) => ({ url: absoluteUrl(path) })),
    ...collections.map((collection) => ({
      url: absoluteUrl(`/collections/${collection.slug}`),
      lastModified: new Date(collection.updatedAt),
    })),
    ...products.map((product) => ({
      url: absoluteUrl(`/products/${product.slug}`),
      lastModified: new Date(product.updatedAt),
    })),
    ...content.posts.map((post) => ({
      url: absoluteUrl(`/blog/${post.slug}`),
      lastModified: new Date(post.updatedAt),
    })),
    ...content.categories.map((category) => ({
      url: absoluteUrl(`/blog/category/${category.slug}`),
      lastModified: new Date(category.updatedAt),
    })),
    ...content.pages.map((page) => ({
      url: absoluteUrl(`/${page.slug}`),
      lastModified: new Date(page.updatedAt),
    })),
  ];
}
