import type {
  CategoryFormValues,
  CollectionFormValues,
  ProductFormValues,
} from "@/server/queries/catalog";

/** Starting values for "new" forms. Plain data, safe to call from server or client code. */
export function blankProduct(): ProductFormValues {
  return {
    id: "",
    name: "",
    slug: "",
    sku: "",
    shortDescription: "",
    description: "",
    regularPrice: 0,
    salePrice: null,
    images: [],
    category: null,
    collections: [],
    routineStep: null,
    ingredients: [],
    benefits: [],
    recommendedFor: [],
    usage: "",
    variants: [],
    stock: 0,
    featured: false,
    bestseller: false,
    status: "draft",
    seoTitle: "",
    seoDescription: "",
  };
}

export function blankCategory(): CategoryFormValues {
  return { id: "", name: "", slug: "", order: 0, image: null, seoTitle: "", seoDescription: "" };
}

export function blankCollection(): CollectionFormValues {
  return {
    id: "",
    name: "",
    slug: "",
    kind: "type",
    rule: "manual",
    image: null,
    description: "",
    seoTitle: "",
    seoDescription: "",
  };
}

export const ROUTINE_STEP_OPTIONS = [
  { value: "cleanse", label: "Cleanse" },
  { value: "tone", label: "Tone" },
  { value: "treat", label: "Treat" },
  { value: "moisturise", label: "Moisturise" },
  { value: "protect", label: "Protect" },
] as const;

export const COLLECTION_KIND_OPTIONS = [
  { value: "type", label: "Product type" },
  { value: "concern", label: "Skin concern" },
  { value: "range", label: "Range" },
  { value: "merch", label: "Merchandising" },
] as const;
