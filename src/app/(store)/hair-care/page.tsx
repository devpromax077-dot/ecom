import type { Metadata } from "next";
import { CategoryPage } from "@/components/store/category-page";
import { hairCareLinks } from "@/content/site";
import type { RawSearchParams } from "@/lib/storefront-rules";

const text = "Shampoos and masks for your hair and scalp.";

export const metadata: Metadata = {
  title: "Hair care",
  description: text,
  alternates: { canonical: "/hair-care" },
};

export default function HairCarePage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return (
    <CategoryPage
      slug="hair-care"
      title="Hair care"
      text={text}
      links={hairCareLinks}
      searchParams={searchParams}
    />
  );
}
