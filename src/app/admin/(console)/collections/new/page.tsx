import type { Metadata } from "next";
import { CollectionForm } from "@/components/admin/taxonomy-forms";
import { blankCollection } from "@/lib/admin-defaults";

export const metadata: Metadata = { title: "New collection" };

export default function NewCollectionPage() {
  return <CollectionForm mode="create" initial={blankCollection()} />;
}
