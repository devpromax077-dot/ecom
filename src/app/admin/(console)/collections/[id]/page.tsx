import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CollectionForm } from "@/components/admin/taxonomy-forms";
import { getCollectionForm } from "@/server/queries/catalog";

export const metadata: Metadata = { title: "Edit collection" };

export default function EditCollectionPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading collection…</p>}>
      <EditCollection params={params} />
    </Suspense>
  );
}

async function EditCollection({ params }: { params: Promise<{ id: string }> }) {
  const collection = await getCollectionForm((await params).id);
  if (!collection) notFound();
  return <CollectionForm mode="edit" initial={collection} />;
}
