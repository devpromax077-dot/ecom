import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import {
  getProductForm,
  listCategoryOptions,
  listCollectionOptions,
} from "@/server/queries/catalog";

export const metadata: Metadata = { title: "Edit product" };

export default function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-muted">Loading product…</p>}>
      <EditProduct params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditProduct({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const [{ id }, { notice }] = await Promise.all([params, searchParams]);
  const [product, categories, collections] = await Promise.all([
    getProductForm(id),
    listCategoryOptions(),
    listCollectionOptions(),
  ]);
  if (!product) notFound();

  return (
    <ProductForm
      mode="edit"
      initial={product}
      categories={categories}
      collections={collections}
      notice={notice === "created" ? "created" : undefined}
    />
  );
}
