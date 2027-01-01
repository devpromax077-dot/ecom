"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { saveProductAction, type ActionFailure } from "@/server/actions/catalog";
import type { ProductFormValues, TaxonomyOption } from "@/server/queries/catalog";
import { Button } from "@/components/ui/button";
import { Field, inputClass, selectClass, textareaClass } from "@/components/ui/field";
import { PRODUCT_STATUSES, type ProductStatus } from "@/lib/catalog-rules";
import { ROUTINE_STEP_OPTIONS } from "@/lib/admin-defaults";
import { ImageUploader } from "./image-uploader";

type DraftVariant = {
  sku: string;
  title: string;
  price: string;
  salePrice: string;
  stock: string;
  image: string | null;
};

/** Number inputs stay as text while editing and are converted when the form is submitted. */
type Draft = {
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  regularPrice: string;
  salePrice: string;
  images: string[];
  category: string;
  collections: string[];
  routineStep: string;
  ingredientsText: string;
  benefitsText: string;
  recommendedForText: string;
  usage: string;
  variants: DraftVariant[];
  stock: string;
  featured: boolean;
  bestseller: boolean;
  status: ProductStatus;
  seoTitle: string;
  seoDescription: string;
};

function toDraft(values: ProductFormValues): Draft {
  return {
    name: values.name,
    slug: values.slug,
    sku: values.sku,
    shortDescription: values.shortDescription,
    description: values.description,
    regularPrice: values.regularPrice ? String(values.regularPrice) : "",
    salePrice: values.salePrice === null ? "" : String(values.salePrice),
    images: values.images,
    category: values.category ?? "",
    collections: values.collections,
    routineStep: values.routineStep ?? "",
    ingredientsText: values.ingredients.join("\n"),
    benefitsText: values.benefits.join("\n"),
    recommendedForText: values.recommendedFor.join("\n"),
    usage: values.usage,
    variants: values.variants.map((variant) => ({
      sku: variant.sku,
      title: variant.title,
      price: String(variant.price),
      salePrice: variant.salePrice === null ? "" : String(variant.salePrice),
      stock: String(variant.stock),
      image: variant.image,
    })),
    stock: String(values.stock),
    featured: values.featured,
    bestseller: values.bestseller,
    status: values.status,
    seoTitle: values.seoTitle,
    seoDescription: values.seoDescription,
  };
}

const blankVariant = (): DraftVariant => ({
  sku: "",
  title: "",
  price: "",
  salePrice: "",
  stock: "0",
  image: null,
});

/** Empty text becomes null; anything else becomes a number (NaN is caught by the server). */
function optionalNumber(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}

function lines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function toPayload(draft: Draft) {
  const hasVariants = draft.variants.length > 0;
  return {
    name: draft.name,
    slug: draft.slug,
    sku: draft.sku.trim() || null,
    shortDescription: draft.shortDescription,
    description: draft.description,
    regularPrice: optionalNumber(draft.regularPrice) ?? 0,
    salePrice: optionalNumber(draft.salePrice),
    images: draft.images,
    category: draft.category || null,
    collections: draft.collections,
    routineStep: draft.routineStep || null,
    ingredients: lines(draft.ingredientsText),
    benefits: lines(draft.benefitsText),
    recommendedFor: lines(draft.recommendedForText),
    usage: draft.usage,
    variants: draft.variants.map((variant) => ({
      sku: variant.sku,
      title: variant.title,
      price: optionalNumber(variant.price) ?? 0,
      salePrice: optionalNumber(variant.salePrice),
      stock: optionalNumber(variant.stock) ?? 0,
      image: variant.image,
    })),
    stock: hasVariants ? 0 : (optionalNumber(draft.stock) ?? 0),
    featured: draft.featured,
    bestseller: draft.bestseller,
    status: draft.status,
    seoTitle: draft.seoTitle,
    seoDescription: draft.seoDescription,
  };
}

type Notice =
  | { kind: "none" }
  | { kind: "created" }
  | { kind: "saved" }
  | { kind: "error"; failure: ActionFailure };

function Section({ title, children, id }: { title: string; children: ReactNode; id: string }) {
  return (
    <section
      aria-labelledby={id}
      className="rounded-card border-divider grid gap-5 border bg-white p-6"
    >
      <h2 id={id} className="text-ink font-display text-xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function ProductForm({
  mode,
  initial,
  categories,
  collections,
  notice,
}: {
  mode: "create" | "edit";
  initial: ProductFormValues;
  categories: TaxonomyOption[];
  collections: TaxonomyOption[];
  notice?: "created";
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));
  const [result, setResult] = useState<Notice>(
    notice === "created" ? { kind: "created" } : { kind: "none" },
  );
  const [pending, startTransition] = useTransition();

  const errors = result.kind === "error" ? result.failure.fieldErrors : {};
  const fieldError = (key: string) => errors[key];
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const updateVariant = (index: number, patch: Partial<DraftVariant>) =>
    setDraft((d) => ({
      ...d,
      variants: d.variants.map((variant, i) => (i === index ? { ...variant, ...patch } : variant)),
    }));
  const hasVariants = draft.variants.length > 0;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult({ kind: "none" });
    const payload = toPayload(draft);
    startTransition(async () => {
      const response = await saveProductAction(payload, mode === "edit" ? initial.id : null);
      if (!response.ok) {
        setResult({ kind: "error", failure: response });
        return;
      }
      if (mode === "create") {
        router.replace(`/admin/products/${response.data.id}?notice=created`);
        return;
      }
      setResult({ kind: "saved" });
      router.refresh();
    });
  }

  const errorEntries = result.kind === "error" ? Object.entries(result.failure.fieldErrors) : [];
  const problems = result.kind === "error" ? result.failure.problems : [];

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/products"
            className="text-primary text-sm font-semibold underline underline-offset-4"
          >
            Back to products
          </Link>
          <h1 className="text-ink font-display mt-2 text-3xl">
            {mode === "create" ? "New product" : draft.name || "Edit product"}
          </h1>
        </div>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : "Save product"}
        </Button>
      </div>

      {result.kind === "created" || result.kind === "saved" ? (
        <p role="status" className="bg-petal rounded-control text-ink px-4 py-3 font-semibold">
          {result.kind === "created" ? "Product created." : "Changes saved."}
        </p>
      ) : null}

      {result.kind === "error" ? (
        <div
          role="alert"
          className="border-danger rounded-card text-ink grid gap-2 border bg-white p-4"
        >
          <p className="text-danger font-semibold">{result.failure.message}</p>
          {problems.length > 0 ? (
            <ul className="list-disc pl-5 text-sm">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          ) : null}
          {errorEntries.length > 0 ? (
            <ul className="list-disc pl-5 text-sm">
              {errorEntries.map(([key, message]) => (
                <li key={key}>{message}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <Section id="basics" title="Basics">
        <Field id="name" label="Name" error={fieldError("name")}>
          <input
            id="name"
            className={inputClass}
            value={draft.name}
            onChange={(e) => update("name", e.target.value)}
            aria-invalid={fieldError("name") ? true : undefined}
            aria-describedby={fieldError("name") ? "name-error" : undefined}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="slug"
            label="Web address (slug)"
            hint="Leave blank to create it from the name. It stays the same when you rename the product."
            error={fieldError("slug")}
          >
            <input
              id="slug"
              className={inputClass}
              value={draft.slug}
              onChange={(e) => update("slug", e.target.value)}
              aria-describedby="slug-hint"
            />
          </Field>
          <Field
            id="sku"
            label="SKU"
            hint="Unique across products and variants."
            error={fieldError("sku")}
          >
            <input
              id="sku"
              className={inputClass}
              value={draft.sku}
              onChange={(e) => update("sku", e.target.value)}
              aria-invalid={fieldError("sku") ? true : undefined}
            />
          </Field>
        </div>
        <Field
          id="shortDescription"
          label="Short description"
          error={fieldError("shortDescription")}
        >
          <textarea
            id="shortDescription"
            className={textareaClass}
            maxLength={300}
            value={draft.shortDescription}
            onChange={(e) => update("shortDescription", e.target.value)}
          />
        </Field>
      </Section>

      <Section id="details" title="Product page sections">
        <p className="text-muted text-sm">
          Each box is a fold-out section on the product page, in this order. Leave one empty to hide
          it.
        </p>
        <Field id="description" label="Description" error={fieldError("description")}>
          <textarea
            id="description"
            className={`${textareaClass} min-h-40`}
            maxLength={5000}
            value={draft.description}
            onChange={(e) => update("description", e.target.value)}
          />
        </Field>
        <Field
          id="benefits"
          label="Benefits"
          hint="One per line. Describe only what you can support."
          error={fieldError("benefits")}
        >
          <textarea
            id="benefits"
            className={textareaClass}
            value={draft.benefitsText}
            onChange={(e) => update("benefitsText", e.target.value)}
          />
        </Field>
        <Field
          id="recommendedFor"
          label="Recommended for"
          hint="One per line. For example: Dry skin."
          error={fieldError("recommendedFor")}
        >
          <textarea
            id="recommendedFor"
            className={textareaClass}
            value={draft.recommendedForText}
            onChange={(e) => update("recommendedForText", e.target.value)}
          />
        </Field>
        <Field
          id="ingredients"
          label="Ingredients"
          hint="One per line."
          error={fieldError("ingredients")}
        >
          <textarea
            id="ingredients"
            className={textareaClass}
            value={draft.ingredientsText}
            onChange={(e) => update("ingredientsText", e.target.value)}
          />
        </Field>
        <Field id="usage" label="How to use" error={fieldError("usage")}>
          <textarea
            id="usage"
            className={textareaClass}
            maxLength={2000}
            value={draft.usage}
            onChange={(e) => update("usage", e.target.value)}
          />
        </Field>
      </Section>

      <Section id="pricing" title="Pricing and stock">
        <div className="grid gap-5 sm:grid-cols-3">
          <Field id="regularPrice" label="Regular price (PKR)" error={fieldError("regularPrice")}>
            <input
              id="regularPrice"
              inputMode="numeric"
              className={inputClass}
              value={draft.regularPrice}
              onChange={(e) => update("regularPrice", e.target.value)}
              aria-invalid={fieldError("regularPrice") ? true : undefined}
            />
          </Field>
          <Field
            id="salePrice"
            label="Sale price (PKR)"
            hint="Optional. Must be lower."
            error={fieldError("salePrice")}
          >
            <input
              id="salePrice"
              inputMode="numeric"
              className={inputClass}
              value={draft.salePrice}
              onChange={(e) => update("salePrice", e.target.value)}
            />
          </Field>
          <Field
            id="stock"
            label="Stock"
            hint={hasVariants ? "Stock is set per variant below." : undefined}
            error={fieldError("stock")}
          >
            <input
              id="stock"
              inputMode="numeric"
              disabled={hasVariants}
              className={inputClass}
              value={hasVariants ? "" : draft.stock}
              placeholder={hasVariants ? "Per variant" : undefined}
              onChange={(e) => update("stock", e.target.value)}
            />
          </Field>
        </div>

        <fieldset className="grid gap-4">
          <legend className="text-ink text-sm font-semibold">Variants (optional)</legend>
          <p className="text-muted text-sm">
            Add sizes or options with their own price and stock. Orders decrement the chosen
            variant.
          </p>
          {draft.variants.map((variant, index) => (
            <div
              key={index}
              className="border-line rounded-control grid gap-3 border p-4 sm:grid-cols-6"
            >
              <Field
                id={`variant-${index}-title`}
                label="Name"
                className="sm:col-span-2"
                error={fieldError(`variants.${index}.title`)}
              >
                <input
                  id={`variant-${index}-title`}
                  className={inputClass}
                  value={variant.title}
                  onChange={(e) => updateVariant(index, { title: e.target.value })}
                />
              </Field>
              <Field
                id={`variant-${index}-sku`}
                label="SKU"
                error={fieldError(`variants.${index}.sku`)}
              >
                <input
                  id={`variant-${index}-sku`}
                  className={inputClass}
                  value={variant.sku}
                  onChange={(e) => updateVariant(index, { sku: e.target.value })}
                />
              </Field>
              <Field
                id={`variant-${index}-price`}
                label="Price"
                error={fieldError(`variants.${index}.price`)}
              >
                <input
                  id={`variant-${index}-price`}
                  inputMode="numeric"
                  className={inputClass}
                  value={variant.price}
                  onChange={(e) => updateVariant(index, { price: e.target.value })}
                />
              </Field>
              <Field
                id={`variant-${index}-sale`}
                label="Sale price"
                error={fieldError(`variants.${index}.salePrice`)}
              >
                <input
                  id={`variant-${index}-sale`}
                  inputMode="numeric"
                  className={inputClass}
                  value={variant.salePrice}
                  onChange={(e) => updateVariant(index, { salePrice: e.target.value })}
                />
              </Field>
              <Field
                id={`variant-${index}-stock`}
                label="Stock"
                error={fieldError(`variants.${index}.stock`)}
              >
                <input
                  id={`variant-${index}-stock`}
                  inputMode="numeric"
                  className={inputClass}
                  value={variant.stock}
                  onChange={(e) => updateVariant(index, { stock: e.target.value })}
                />
              </Field>
              <div className="flex items-end sm:col-span-6">
                <Button
                  variant="tertiary"
                  size="sm"
                  type="button"
                  onClick={() =>
                    update(
                      "variants",
                      draft.variants.filter((_, i) => i !== index),
                    )
                  }
                >
                  Remove variant
                </Button>
              </div>
            </div>
          ))}
          <div>
            <Button
              variant="secondary"
              size="sm"
              type="button"
              disabled={draft.variants.length >= 20}
              onClick={() => update("variants", [...draft.variants, blankVariant()])}
            >
              Add variant
            </Button>
          </div>
        </fieldset>
      </Section>

      <Section id="media" title="Images">
        <ImageUploader
          label="Product images"
          images={draft.images}
          onChange={(images) => update("images", images)}
          max={10}
          error={fieldError("images")}
          hint="Use 4:5 portrait photos, for example 1200 by 1500 pixels. JPEG, PNG or WebP, up to 5 MB. The first image is the main one shown in listings."
        />
      </Section>

      <Section id="organise" title="Organisation">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="category" label="Category" error={fieldError("category")}>
            <select
              id="category"
              className={selectClass}
              value={draft.category}
              onChange={(e) => update("category", e.target.value)}
            >
              <option value="">No category</option>
              {categories.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          </Field>
          <Field
            id="routineStep"
            label="Routine step"
            hint="Shown on product cards and the routine path."
          >
            <select
              id="routineStep"
              className={selectClass}
              value={draft.routineStep}
              onChange={(e) => update("routineStep", e.target.value)}
            >
              <option value="">Not part of the routine</option>
              {ROUTINE_STEP_OPTIONS.map((step) => (
                <option key={step.value} value={step.value}>
                  {step.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <fieldset className="grid gap-2">
          <legend className="text-ink text-sm font-semibold">Collections</legend>
          {collections.length === 0 ? (
            <p className="text-muted text-sm">
              No collections yet.{" "}
              <Link href="/admin/collections/new" className="text-primary underline">
                Create one
              </Link>
              .
            </p>
          ) : (
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {collections.map((option) => (
                <label
                  key={option.id}
                  className="text-ink inline-flex min-h-11 items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={draft.collections.includes(option.id)}
                    onChange={(e) =>
                      update(
                        "collections",
                        e.target.checked
                          ? [...draft.collections, option.id]
                          : draft.collections.filter((id) => id !== option.id),
                      )
                    }
                  />
                  {option.name}
                </label>
              ))}
            </div>
          )}
          {fieldError("collections") ? (
            <p className="text-danger text-sm font-semibold">{fieldError("collections")}</p>
          ) : null}
        </fieldset>
        <div className="flex flex-wrap gap-6">
          <label className="text-ink inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              className="size-5"
              checked={draft.featured}
              onChange={(e) => update("featured", e.target.checked)}
            />
            Featured on the home page
          </label>
          <label className="text-ink inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              className="size-5"
              checked={draft.bestseller}
              onChange={(e) => update("bestseller", e.target.checked)}
            />
            Best seller
          </label>
        </div>
      </Section>

      <Section id="publishing" title="Publishing and search">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="status"
            label="Status"
            hint="Published products appear on the storefront. Publishing needs at least one image and a price."
            error={fieldError("status")}
          >
            <select
              id="status"
              className={selectClass}
              value={draft.status}
              onChange={(e) => update("status", e.target.value as ProductStatus)}
            >
              {PRODUCT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status === "draft" ? "Draft" : status === "published" ? "Published" : "Archived"}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="seoTitle"
            label="Search title"
            hint="Up to 70 characters."
            error={fieldError("seoTitle")}
          >
            <input
              id="seoTitle"
              className={inputClass}
              maxLength={70}
              value={draft.seoTitle}
              onChange={(e) => update("seoTitle", e.target.value)}
            />
          </Field>
          <Field
            id="seoDescription"
            label="Search description"
            hint="Up to 180 characters."
            error={fieldError("seoDescription")}
          >
            <input
              id="seoDescription"
              className={inputClass}
              maxLength={180}
              value={draft.seoDescription}
              onChange={(e) => update("seoDescription", e.target.value)}
            />
          </Field>
        </div>
      </Section>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : "Save product"}
        </Button>
      </div>
    </form>
  );
}
