import { afterEach, describe, expect, it, vi } from "vitest";
import { absoluteUrl, breadcrumbJsonLd, productJsonLd, serializeJsonLd } from "@/lib/seo";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("absoluteUrl", () => {
  it("joins paths onto the configured site URL without doubled slashes", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://lumera.test/");
    expect(absoluteUrl("/shop")).toBe("https://lumera.test/shop");
    expect(absoluteUrl("shop")).toBe("https://lumera.test/shop");
  });

  it("leaves full URLs unchanged", () => {
    expect(absoluteUrl("https://cdn.example.com/a.jpg")).toBe("https://cdn.example.com/a.jpg");
  });
});

describe("serializeJsonLd", () => {
  it("escapes angle brackets so content cannot close the script tag", () => {
    const output = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(output).not.toContain("<");
    expect(JSON.parse(output)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});

describe("productJsonLd", () => {
  const base = {
    name: "Niacinamide Serum",
    description: "Placeholder copy.",
    slug: "niacinamide-serum",
    images: ["/samples/niacinamide-serum.webp"],
    sku: "SAMPLE-SER-002",
    price: 1500,
    inStock: true,
  };

  it("describes the offer in rupees with availability", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://lumera.test");
    const data = productJsonLd(base) as {
      offers: { price: number; priceCurrency: string; availability: string; url: string };
      image: string[];
    };
    expect(data.offers).toMatchObject({
      price: 1500,
      priceCurrency: "PKR",
      availability: "https://schema.org/InStock",
      url: "https://lumera.test/products/niacinamide-serum",
    });
    expect(data.image).toEqual(["https://lumera.test/samples/niacinamide-serum.webp"]);
  });

  it("marks sold-out products and never adds ratings", () => {
    const data = productJsonLd({ ...base, inStock: false, sku: null });
    expect(JSON.stringify(data)).toContain("https://schema.org/OutOfStock");
    expect(JSON.stringify(data)).not.toContain("aggregateRating");
    expect(data).not.toHaveProperty("sku");
  });
});

describe("breadcrumbJsonLd", () => {
  it("numbers the items from one", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://lumera.test");
    const data = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Shop", path: "/shop" },
    ]) as { itemListElement: { position: number; item: string }[] };
    expect(data.itemListElement.map((item) => item.position)).toEqual([1, 2]);
    expect(data.itemListElement[1]?.item).toBe("https://lumera.test/shop");
  });
});
