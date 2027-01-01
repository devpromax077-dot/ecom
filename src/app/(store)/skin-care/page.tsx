import type { Metadata } from "next";
import { CategoryPage } from "@/components/store/category-page";
import { skinCareLinks } from "@/content/site";
import type { RawSearchParams } from "@/lib/storefront-rules";

const text = "Face wash, toners, serums, creams and sun care for an everyday routine.";

export const metadata: Metadata = {
  title: "Skin care",
  description: text,
  alternates: { canonical: "/skin-care" },
};

export default function SkinCarePage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return (
    <CategoryPage
      slug="skin-care"
      title="Skin care"
      text={text}
      links={skinCareLinks}
      searchParams={searchParams}
    />
  );
}
