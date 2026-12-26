import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { routineSteps } from "@/content/site";
import { Container } from "@/components/ui/container";
import { Breadcrumbs, type Crumb } from "@/components/store/breadcrumbs";
import { JsonLd } from "@/components/store/json-ld";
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
  const crumbs: Crumb[] = [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/shop" },
    ...(product.category
      ? [{ label: product.category.name, href: `/shop?category=${product.category.slug}` }]
      : []),
    { label: product.name },
  ];

  const structured = breadcrumbJsonLd(
    crumbs.flatMap((crumb) =>
      crumb.href
        ? [{ name: crumb.label, path: crumb.href }]
        : [{ name: crumb.label, path: `/products/${product.slug}` }],
    ),
  );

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
        <Breadcrumbs items={crumbs} />

        <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <ProductGallery images={product.images} name={product.name} />

          <div className="lg:sticky lg:top-28 lg:self-start">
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

            <div className="mt-8">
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

        <div className="mt-16 grid gap-12 lg:grid-cols-2 lg:gap-16">
          {product.description ? (
            <section aria-labelledby="about-heading">
              <h2 id="about-heading" className="text-h3">
                About this product
              </h2>
              <p className="text-ink mt-4 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </section>
          ) : null}

          {product.components.length > 0 ? (
            <section aria-labelledby="included-heading">
              <h2 id="included-heading" className="text-h3">
                What is in the set
              </h2>
              <ul className="mt-4 space-y-3">
                {product.components.map((component) => (
                  <li key={component.slug}>
                    <Link
                      href={`/products/${component.slug}`}
                      className="text-ink hover:text-primary font-semibold underline-offset-4 hover:underline"
                    >
                      {component.name}
                    </Link>
                    {component.quantity > 1 ? (
                      <span className="text-muted"> × {component.quantity}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {product.benefits.length > 0 ? (
            <section aria-labelledby="benefits-heading">
              <h2 id="benefits-heading" className="text-h3">
                Benefits
              </h2>
              <ul className="text-ink mt-4 list-disc space-y-2 pl-5">
                {product.benefits.map((benefit) => (
                  <li key={benefit}>{benefit}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {product.ingredients.length > 0 ? (
            <section aria-labelledby="ingredients-heading">
              <h2 id="ingredients-heading" className="text-h3">
                Ingredients
              </h2>
              <p className="text-ink mt-4 leading-relaxed">{product.ingredients.join(", ")}</p>
            </section>
          ) : null}

          {product.usage ? (
            <section aria-labelledby="usage-heading">
              <h2 id="usage-heading" className="text-h3">
                How to use
              </h2>
              <p className="text-ink mt-4 leading-relaxed whitespace-pre-line">{product.usage}</p>
            </section>
          ) : null}
        </div>
      </Container>
    </>
  );
}
