import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageForm } from "@/components/admin/content-forms";
import { getPageForm } from "@/server/queries/admin-content";

export const metadata: Metadata = { title: "Edit page" };

export default function EditContentPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading page…</p>}>
      <EditPage params={params} />
    </Suspense>
  );
}

async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const page = await getPageForm((await params).id);
  if (!page) notFound();
  return <PageForm initial={page} />;
}
