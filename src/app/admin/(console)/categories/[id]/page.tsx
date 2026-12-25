import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CategoryForm } from "@/components/admin/taxonomy-forms";
import { getCategoryForm } from "@/server/queries/catalog";

export const metadata: Metadata = { title: "Edit category" };

export default function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading category…</p>}>
      <EditCategory params={params} />
    </Suspense>
  );
}

async function EditCategory({ params }: { params: Promise<{ id: string }> }) {
  const category = await getCategoryForm((await params).id);
  if (!category) notFound();
  return <CategoryForm mode="edit" initial={category} />;
}
