import { describe, expect, it } from "vitest";
import { contactSchema, pageInputSchema, postInputSchema } from "@/validation/content";

const validPost = {
  title: "Build a simple routine",
  slug: "build-a-simple-routine",
  excerpt: "",
  body: "",
  categoryId: "",
  status: "draft",
  seoTitle: "",
  seoDescription: "",
};

describe("postInputSchema", () => {
  it("accepts a draft and turns blank optional fields into null", () => {
    const parsed = postInputSchema.parse(validPost);
    expect(parsed.categoryId).toBeNull();
    expect(parsed.seoTitle).toBeNull();
    expect(parsed.excerpt).toBe("");
  });

  it("requires a lowercase hyphenated slug", () => {
    expect(postInputSchema.safeParse({ ...validPost, slug: "Not A Slug" }).success).toBe(false);
    expect(postInputSchema.safeParse({ ...validPost, slug: "double--hyphen" }).success).toBe(false);
  });

  it("rejects an unknown status and a malformed category id", () => {
    expect(postInputSchema.safeParse({ ...validPost, status: "archived" }).success).toBe(false);
    expect(postInputSchema.safeParse({ ...validPost, categoryId: "not-an-id" }).success).toBe(
      false,
    );
  });
});

describe("pageInputSchema", () => {
  it("accepts a published template page", () => {
    const result = pageInputSchema.safeParse({
      title: "Returns policy",
      slug: "returns-policy",
      body: "Text",
      published: true,
      isTemplate: true,
    });
    expect(result.success).toBe(true);
  });
});

describe("contactSchema", () => {
  const base = {
    name: "Ayesha Khan",
    email: "ayesha@example.com",
    phone: "",
    message: "Do you deliver to Lahore?",
    website: "",
  };

  it("normalises a Pakistani mobile number and treats a blank one as absent", () => {
    expect(contactSchema.parse(base).phone).toBeNull();
    expect(contactSchema.parse({ ...base, phone: "0300 123 4567" }).phone).toBe("+923001234567");
  });

  it("rejects an invalid email, phone or a very short message", () => {
    expect(contactSchema.safeParse({ ...base, email: "nope" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, phone: "12345" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, message: "hi" }).success).toBe(false);
  });
});
