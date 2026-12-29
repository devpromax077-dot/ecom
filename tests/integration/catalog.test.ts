import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AuditLog, Category, Collection, Product } from "@/server/models";
import {
  CatalogError,
  createCategory,
  createCollection,
  createProduct,
  setProductStatus,
  updateCategory,
  updateProduct,
} from "@/server/services/catalog";
import { productInputSchema, type ProductInput } from "@/validation/catalog";
import { connectTestDb, disconnectTestDb, resetTestDb } from "./db";

const ACTOR = "admin-user-1";
const IMAGE = "/uploads/2026/test.jpg";

function input(overrides: Record<string, unknown> = {}): ProductInput {
  return productInputSchema.parse({
    name: "Gentle Foam Cleanser",
    slug: "",
    sku: null,
    shortDescription: "",
    description: "",
    regularPrice: 1200,
    salePrice: null,
    images: [],
    category: null,
    collections: [],
    routineStep: "cleanse",
    ingredients: [],
    benefits: [],
    recommendedFor: [],
    usage: "",
    variants: [],
    stock: 10,
    featured: false,
    bestseller: false,
    status: "draft",
    seoTitle: "",
    seoDescription: "",
    ...overrides,
  });
}

async function expectCatalogError(promise: Promise<unknown>, code: string) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(CatalogError);
  expect((error as CatalogError).code).toBe(code);
  return error as CatalogError;
}

beforeAll(async () => {
  await connectTestDb();
});

beforeEach(async () => {
  await resetTestDb();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe("product creation", () => {
  it("creates a draft with a slug derived from the name", async () => {
    const { id, slug } = await createProduct(input(), ACTOR);
    const product = await Product.findById(id).lean();

    expect(slug).toBe("gentle-foam-cleanser");
    expect(product?.status).toBe("draft");
    expect(product?.publishedAt).toBeNull();
  });

  it("suffixes a duplicate slug instead of failing", async () => {
    await createProduct(input(), ACTOR);
    const second = await createProduct(input(), ACTOR);
    expect(second.slug).toBe("gentle-foam-cleanser-2");
  });

  it("falls back to a generated slug for names without Latin letters", async () => {
    const { slug } = await createProduct(input({ name: "گلاب پانی" }), ACTOR);
    expect(slug).toMatch(/^item-[a-f0-9]{6}$/);
  });

  it("keeps stock on the variants when the product has variants", async () => {
    const { id } = await createProduct(
      input({
        variants: [
          { sku: "SER-15", title: "15 ml", price: 900, salePrice: null, stock: 4, image: null },
          { sku: "SER-30", title: "30 ml", price: 1600, salePrice: 1400, stock: 7, image: null },
        ],
        stock: 99,
      }),
      ACTOR,
    );
    const product = await Product.findById(id).lean();
    expect(product?.stock).toBe(0);
    expect(product?.variants.map((v: { stock: number }) => v.stock)).toEqual([4, 7]);
  });

  it("rejects a SKU that another product already uses", async () => {
    await createProduct(input({ sku: "CLN-001" }), ACTOR);
    const error = await expectCatalogError(
      createProduct(input({ name: "Other cleanser", sku: "CLN-001" }), ACTOR),
      "SKU_TAKEN",
    );
    expect(error.fieldErrors.sku).toBeDefined();
  });

  it("rejects a variant SKU that matches a product SKU", async () => {
    await createProduct(input({ sku: "TON-001" }), ACTOR);
    const error = await expectCatalogError(
      createProduct(
        input({
          name: "Serum",
          variants: [
            { sku: "TON-001", title: "30 ml", price: 900, salePrice: null, stock: 1, image: null },
          ],
        }),
        ACTOR,
      ),
      "SKU_TAKEN",
    );
    expect(error.fieldErrors["variants.0.sku"]).toBeDefined();
  });

  it("refuses to publish without an image and reports every problem", async () => {
    const error = await expectCatalogError(
      createProduct(input({ status: "published", images: [] }), ACTOR),
      "NOT_PUBLISHABLE",
    );
    expect(error.problems).toContain("Add at least one image.");
    expect(await Product.countDocuments()).toBe(0);
  });

  it("rejects a category that does not exist", async () => {
    const error = await expectCatalogError(
      createProduct(input({ category: "64b000000000000000000099" }), ACTOR),
      "INVALID_REFERENCE",
    );
    expect(error.fieldErrors.category).toBeDefined();
  });
});

describe("product updates and status", () => {
  it("publishes once an image is present and stamps publishedAt", async () => {
    const { id } = await createProduct(input({ images: [IMAGE] }), ACTOR);

    await setProductStatus(id, "published", ACTOR);
    const product = await Product.findById(id).lean();

    expect(product?.status).toBe("published");
    expect(product?.publishedAt).toBeInstanceOf(Date);
  });

  it("keeps the original publish date when a published product is edited", async () => {
    const { id } = await createProduct(input({ images: [IMAGE], status: "published" }), ACTOR);
    const first = (await Product.findById(id).lean())?.publishedAt;

    await updateProduct(
      id,
      input({ name: "Gentle Foam Cleanser Plus", images: [IMAGE], status: "published" }),
      ACTOR,
    );
    const after = await Product.findById(id).lean();

    expect(after?.publishedAt?.getTime()).toBe(first?.getTime());
    expect(after?.name).toBe("Gentle Foam Cleanser Plus");
  });

  it("does not change the slug when the name changes, unless a slug is given", async () => {
    const { id, slug } = await createProduct(input(), ACTOR);
    await updateProduct(id, input({ name: "Renamed Cleanser" }), ACTOR);
    expect((await Product.findById(id).lean())?.slug).toBe(slug);
  });

  it("archives a product without deleting it", async () => {
    const { id } = await createProduct(input({ images: [IMAGE] }), ACTOR);
    await setProductStatus(id, "archived", ACTOR);
    expect((await Product.findById(id).lean())?.status).toBe("archived");
  });

  it("returns NOT_FOUND for an unknown product", async () => {
    await expectCatalogError(
      updateProduct("64b000000000000000000042", input(), ACTOR),
      "NOT_FOUND",
    );
  });

  it("keeps SKUs unique when a product is edited to reuse a SKU it already owns", async () => {
    const { id } = await createProduct(input({ sku: "OWN-1" }), ACTOR);
    await updateProduct(id, input({ sku: "OWN-1", name: "Gentle Foam Cleanser" }), ACTOR);
    expect((await Product.findById(id).lean())?.sku).toBe("OWN-1");
  });
});

describe("audit trail", () => {
  it("records who changed products and when", async () => {
    const { id } = await createProduct(input({ images: [IMAGE] }), ACTOR);
    await setProductStatus(id, "published", ACTOR);

    const entries = await AuditLog.find({ target: id }).sort({ createdAt: 1 }).lean();
    expect(entries.map((e) => e.action)).toEqual(["product.create", "product.status"]);
    expect(entries.every((e) => e.actorId === ACTOR)).toBe(true);
  });
});

describe("categories and collections", () => {
  it("creates categories and collections with unique slugs", async () => {
    await createCategory(
      { name: "Skin care", slug: "", order: 1, image: null, seoTitle: "", seoDescription: "" },
      ACTOR,
    );
    const second = await createCategory(
      { name: "Skin care", slug: "", order: 2, image: null, seoTitle: "", seoDescription: "" },
      ACTOR,
    );
    await createCollection(
      {
        name: "Serums",
        slug: "",
        kind: "type",
        rule: "manual",
        image: null,
        description: "",
        seoTitle: "",
        seoDescription: "",
      },
      ACTOR,
    );

    const categories = await Category.find().sort({ order: 1 }).lean();
    expect(categories.map((c) => c.slug)).toEqual(["skin-care", "skin-care-2"]);
    expect(String(categories[1]._id)).toBe(second);
    expect((await Collection.findOne({ slug: "serums" }).lean())?.kind).toBe("type");
  });

  it("keeps a category's slug when its name changes", async () => {
    const id = await createCategory(
      { name: "Hair care", slug: "", order: 1, image: null, seoTitle: "", seoDescription: "" },
      ACTOR,
    );
    await updateCategory(
      id,
      {
        name: "Hair & scalp care",
        slug: "hair-care",
        order: 1,
        image: null,
        seoTitle: "",
        seoDescription: "",
      },
      ACTOR,
    );
    expect((await Category.findById(id).lean())?.slug).toBe("hair-care");
  });
});
