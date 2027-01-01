import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { routineSteps } from "@/content/site";
import { Container } from "@/components/ui/container";
import { JsonLd } from "@/components/store/json-ld";
import { ProductDetails } from "@/components/product/product-details";
import { ProductGallery } from "@/components/product/product-gallery";
import { PurchasePanel } from "@/components/product/purchase-panel";
import { getProduct } from "@/server/queries/storefront";
import { absoluteUrl, breadcrumbJsonLd, productJsonLd } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Product not found", robots: { index: false } };
  const description = product.seoDescription ?? product.shortDescription ?? undefined;
  const image = product.images[0];
  return {
    title: product.seoTitle ?? product.name,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      type: "website",
      title: product.seoTitle ?? product.name,
      description,
      ...(image ? { images: [absoluteUrl(image)] } : {}),
    },
  };
}

/**
 * The lookup happens before any HTML is streamed, so an unknown slug gets a real 404 status
 * rather than a 404 page served with 200. That needs a blocking route, hence instant = false.
 */
export const instant = false;

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const step = routineSteps.find((item) => item.key === product.routineStep);
  // Search engines still get the page's place in the shop; nothing is shown on the page.
  const structured = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Shop", path: "/shop" },
    ...(product.category
      ? [{ name: product.category.name, path: `/shop?category=${product.category.slug}` }]
      : []),
    { name: product.name, path: `/products/${product.slug}` },
  ]);

  return (
    <>
      <JsonLd
        data={productJsonLd({
          name: product.name,
          description: product.shortDescription || product.name,
          slug: product.slug,
          images: product.images,
          sku: product.variants.length ? null : product.sku,
          price: product.price,
          inStock: product.stock !== "out",
        })}
      />
      <JsonLd data={structured} />

      <Container className="pt-8 pb-24">
        <div className="grid gap-6 lg:grid-cols-[0.85fr_1fr] lg:gap-8">
          <ProductGallery images={product.images} name={product.name} />

          <div className="rounded-card bg-white p-5 shadow-sm sm:p-8 lg:sticky lg:top-28 lg:self-start">
            {step ? (
              <Link
                href={step.href}
                className="text-primary text-xs font-semibold tracking-wider uppercase underline-offset-4 hover:underline"
              >
                {step.label} step
              </Link>
            ) : null}
            <h1 className="text-h1 mt-3">{product.name}</h1>
            {product.shortDescription ? (
              <p className="text-muted mt-4 text-lg">{product.shortDescription}</p>
            ) : null}

            <div className="mt-6">
              <PurchasePanel
                productId={product.id}
                variants={product.variants}
                price={product.price}
                compareAt={product.compareAt}
                available={product.available}
                stock={product.stock}
              />
            </div>
          </div>
        </div>

        <ProductDetails product={product} />
      </Container>
    </>
  );
}
