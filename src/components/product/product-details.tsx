import Link from "next/link";
import type { ReactNode } from "react";
import type { ProductDetail } from "@/server/queries/storefront-data";

/**
 * Fold-out product information. Every section comes from the product's own record, edited in
 * the admin form, and a section with nothing in it is left out.
 */
export function ProductDetails({ product }: { product: ProductDetail }) {
  const sections: { title: string; content: ReactNode }[] = [];

  if (product.description) {
    sections.push({ title: "Description", content: <Text>{product.description}</Text> });
  }
  if (product.components.length > 0) {
    sections.push({
      title: "What is in the set",
      content: (
        <ul className="space-y-1">
          {product.components.map((component) => (
            <li key={component.slug}>
              <Link
                href={`/products/${component.slug}`}
                className="text-ink hover:text-primary inline-flex min-h-9 items-center font-semibold underline underline-offset-4"
              >
                {component.name}
              </Link>
              {component.quantity > 1 ? <span> × {component.quantity}</span> : null}
            </li>
          ))}
        </ul>
      ),
    });
  }
  if (product.benefits.length > 0) {
    sections.push({ title: "Benefits", content: <Bullets items={product.benefits} /> });
  }
  if (product.recommendedFor.length > 0) {
    sections.push({
      title: "Recommended for",
      content: <Bullets items={product.recommendedFor} />,
    });
  }
  if (product.ingredients.length > 0) {
    sections.push({ title: "Ingredients", content: <Text>{product.ingredients.join(", ")}</Text> });
  }
  if (product.usage) {
    sections.push({ title: "How to use", content: <Text>{product.usage}</Text> });
  }

  if (sections.length === 0) return null;

  return (
    <section aria-label="Product details" className="mt-14 lg:mt-20">
      {sections.map((section) => (
        <details key={section.title} className="group border-divider border-b">
          <summary className="hover:text-primary flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 transition-colors lg:min-h-19 [&::-webkit-details-marker]:hidden">
            <h2 className="text-xl text-inherit lg:text-2xl">{section.title}</h2>
            <svg
              aria-hidden="true"
              viewBox="0 0 14 14"
              className="size-3.5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
            >
              <path d="M0 7h14" />
              <path
                d="M7 0v14"
                className="origin-center transition-transform duration-200 group-open:scale-y-0"
              />
            </svg>
          </summary>
          <div className="text-muted max-w-3xl pb-7 text-base leading-relaxed lg:text-lg">
            {section.content}
          </div>
        </details>
      ))}
    </section>
  );
}

function Text({ children }: { children: ReactNode }) {
  return <p className="break-words whitespace-pre-line">{children}</p>;
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="marker:text-primary list-disc space-y-2 pl-5">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}
