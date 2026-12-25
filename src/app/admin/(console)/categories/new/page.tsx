import type { Metadata } from "next";
import { CategoryForm } from "@/components/admin/taxonomy-forms";
import { blankCategory } from "@/lib/admin-defaults";

export const metadata: Metadata = { title: "New category" };

export default function NewCategoryPage() {
  return <CategoryForm mode="create" initial={blankCategory()} />;
}
