import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PostForm } from "@/components/admin/content-forms";
import { getPostForm, listBlogCategoryOptions } from "@/server/queries/admin-content";

export const metadata: Metadata = { title: "Edit article" };

export default function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading article…</p>}>
      <EditPost params={params} />
    </Suspense>
  );
}

async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  const [post, categories] = await Promise.all([
    getPostForm((await params).id),
    listBlogCategoryOptions(),
  ]);
  if (!post) notFound();
  return <PostForm mode="edit" initial={post} categories={categories} />;
}
