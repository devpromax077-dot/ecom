import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductForm } from "@/components/admin/product-form";
import { blankProduct } from "@/lib/admin-defaults";
import { listCategoryOptions, listCollectionOptions } from "@/server/queries/catalog";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading form…</p>}>
      <NewProduct />
    </Suspense>
  );
}

async function NewProduct() {
  const [categories, collections] = await Promise.all([
    listCategoryOptions(),
    listCollectionOptions(),
  ]);
  return (
    <ProductForm
      mode="create"
      initial={blankProduct()}
      categories={categories}
      collections={collections}
    />
  );
}
