import { serializeJsonLd } from "@/lib/seo";

/** Structured data for search engines. Rendered as a script with no executable content. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
