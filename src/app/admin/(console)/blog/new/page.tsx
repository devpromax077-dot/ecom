import type { Metadata } from "next";
import { Suspense } from "react";
import { PostForm } from "@/components/admin/content-forms";
import { listBlogCategoryOptions } from "@/server/queries/admin-content";

export const metadata: Metadata = { title: "New article" };

export default function NewPostPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading editor…</p>}>
      <NewPost />
    </Suspense>
  );
}

async function NewPost() {
  const categories = await listBlogCategoryOptions();
  return (
    <PostForm
      mode="create"
      categories={categories}
      initial={{
        id: "",
        title: "",
        slug: "",
        excerpt: "",
        body: "",
        categoryId: "",
        status: "draft",
        seoTitle: "",
        seoDescription: "",
        publishedAt: null,
      }}
    />
  );
}
