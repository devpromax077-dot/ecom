import { describe, expect, it } from "vitest";
import { isAllowedImageUrl, publishProblems, slugify } from "@/lib/catalog-rules";
import { detectImageKind } from "@/lib/image-type";
import {
  productInputSchema,
  collectionInputSchema,
  categoryInputSchema,
} from "@/validation/catalog";

const CAT = "64b000000000000000000001";

function baseProduct(overrides: Record<string, unknown> = {}) {
  return {
    name: "Gentle Foam Cleanser",
    slug: "gentle-foam-cleanser",
    sku: "SKU-1",
    shortDescription: "",
    description: "",
    regularPrice: 1200,
    salePrice: null,
    images: ["/uploads/2026/a.jpg"],
    category: CAT,
    collections: [],
    routineStep: "cleanse",
    ingredients: [],
    benefits: [],
    recommendedFor: [],
    usage: "",
    variants: [],
    stock: 5,
    featured: false,
    bestseller: false,
    status: "draft",
    seoTitle: "",
    seoDescription: "",
    ...overrides,
  };
}

describe("slugify", () => {
  it("makes lowercase hyphenated slugs and strips accents", () => {
    expect(slugify("  Café Rose  Toner!! ")).toBe("cafe-rose-toner");
  });

  it("returns an empty string when there are no Latin letters", () => {
    expect(slugify("گلاب")).toBe("");
  });
});

describe("publishProblems", () => {
  it("passes a product with a name, an image and a price", () => {
    expect(
      publishProblems({
        name: "Toner",
        images: ["/uploads/a.jpg"],
        regularPrice: 900,
        variants: [],
      }),
    ).toEqual([]);
  });

  it("blocks publishing without images", () => {
    expect(
      publishProblems({ name: "Toner", images: [], regularPrice: 900, variants: [] }),
    ).toContain("Add at least one image.");
  });

  it("blocks variants without a price", () => {
    const problems = publishProblems({
      name: "Serum",
      images: ["/uploads/a.jpg"],
      regularPrice: 1600,
      variants: [{ title: "30 ml", price: 0 }],
    });
    expect(problems).toEqual(["Set a price for the 30 ml variant."]);
  });
});

describe("isAllowedImageUrl", () => {
  it("accepts uploads, sample placeholders and https links only", () => {
    expect(isAllowedImageUrl("/uploads/2026/a.jpg")).toBe(true);
    expect(isAllowedImageUrl("/samples/niacinamide-serum.webp")).toBe(true);
    expect(isAllowedImageUrl("https://cdn.example.com/a.jpg")).toBe(true);
    expect(isAllowedImageUrl("http://cdn.example.com/a.jpg")).toBe(false);
    expect(isAllowedImageUrl("javascript:alert(1)")).toBe(false);
    expect(isAllowedImageUrl("/etc/passwd")).toBe(false);
  });

  it("refuses paths that climb out of the image folders", () => {
    expect(isAllowedImageUrl("/samples/../../secrets.env")).toBe(false);
    expect(isAllowedImageUrl("/uploads/../.env.local")).toBe(false);
  });
});

describe("detectImageKind", () => {
  it("recognises JPEG, PNG and WebP by signature", () => {
    expect(detectImageKind(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]))).toBe("jpeg");
    expect(
      detectImageKind(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])),
    ).toBe("png");
    const webp = new Uint8Array(12);
    webp.set([0x52, 0x49, 0x46, 0x46], 0);
    webp.set([0x57, 0x45, 0x42, 0x50], 8);
    expect(detectImageKind(webp)).toBe("webp");
  });

  it("rejects other content, including a script with an image extension", () => {
    expect(detectImageKind(new TextEncoder().encode("<script>alert(1)</script>"))).toBeNull();
    expect(detectImageKind(new Uint8Array([]))).toBeNull();
  });
});

describe("productInputSchema", () => {
  it("accepts a valid product", () => {
    expect(productInputSchema.safeParse(baseProduct()).success).toBe(true);
  });

  it("rejects a sale price that is not below the regular price", () => {
    const result = productInputSchema.safeParse(baseProduct({ salePrice: 1200 }));
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.path).toEqual(["salePrice"]);
  });

  it("rejects fractional rupees", () => {
    expect(productInputSchema.safeParse(baseProduct({ regularPrice: 1200.5 })).success).toBe(false);
  });

  it("rejects duplicate variant SKUs, case-insensitively", () => {
    const variant = {
      sku: "A-1",
      title: "30 ml",
      price: 900,
      salePrice: null,
      stock: 1,
      image: null,
    };
    const result = productInputSchema.safeParse(
      baseProduct({ variants: [variant, { ...variant, sku: "a-1", title: "50 ml" }] }),
    );
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.path).toEqual(["variants", 1, "sku"]);
  });

  it("rejects an image URL outside uploads or https", () => {
    expect(
      productInputSchema.safeParse(baseProduct({ images: ["http://x.test/a.jpg"] })).success,
    ).toBe(false);
  });

  it("rejects a category id that is not an ObjectId", () => {
    expect(productInputSchema.safeParse(baseProduct({ category: "not-an-id" })).success).toBe(
      false,
    );
  });

  it("rejects an unknown status", () => {
    expect(productInputSchema.safeParse(baseProduct({ status: "live" })).success).toBe(false);
  });
});

describe("taxonomy schemas", () => {
  it("validates categories and collections", () => {
    expect(
      categoryInputSchema.safeParse({
        name: "Skin care",
        slug: "skin-care",
        order: 1,
        image: null,
        seoTitle: "",
        seoDescription: "",
      }).success,
    ).toBe(true);
    expect(
      collectionInputSchema.safeParse({
        name: "Serums",
        slug: "serums",
        kind: "type",
        rule: "manual",
        image: null,
        description: "",
        seoTitle: "",
        seoDescription: "",
      }).success,
    ).toBe(true);
    expect(
      collectionInputSchema.safeParse({
        name: "Serums",
        slug: "serums",
        kind: "bogus",
        rule: "manual",
        image: null,
        description: "",
        seoTitle: "",
        seoDescription: "",
      }).success,
    ).toBe(false);
  });
});
