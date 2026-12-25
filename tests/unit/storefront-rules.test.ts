import { describe, expect, it } from "vitest";
import {
  discountPercent,
  listingHref,
  parseListingParams,
  priceBounds,
  stockStatus,
} from "@/lib/storefront-rules";

describe("parseListingParams", () => {
  it("uses the defaults when nothing is given", () => {
    expect(parseListingParams({}, "featured")).toEqual({
      sort: "featured",
      page: 1,
      step: null,
      band: null,
      inStock: false,
      category: null,
      q: "",
    });
  });

  it("ignores values it does not recognise", () => {
    const params = parseListingParams(
      { sort: "rating", step: "shave", price: "free", category: "../admin", stock: "yes" },
      "newest",
    );
    expect(params.sort).toBe("newest");
    expect(params.step).toBeNull();
    expect(params.band).toBeNull();
    expect(params.category).toBeNull();
    expect(params.inStock).toBe(false);
  });

  it("keeps valid filters and reads the first value of repeated keys", () => {
    const params = parseListingParams(
      {
        sort: "price-asc",
        step: ["tone", "treat"],
        price: "1000-1999",
        stock: "1",
        category: "skin-care",
      },
      "featured",
    );
    expect(params).toMatchObject({
      sort: "price-asc",
      step: "tone",
      band: "1000-1999",
      inStock: true,
      category: "skin-care",
    });
  });

  it("clamps the page number and falls back to page 1 for nonsense", () => {
    expect(parseListingParams({ page: "3" }, "featured").page).toBe(3);
    expect(parseListingParams({ page: "0" }, "featured").page).toBe(1);
    expect(parseListingParams({ page: "-4" }, "featured").page).toBe(1);
    expect(parseListingParams({ page: "abc" }, "featured").page).toBe(1);
    expect(parseListingParams({ page: "999999" }, "featured").page).toBe(500);
  });

  it("trims and limits the search term", () => {
    expect(parseListingParams({ q: "  serum  " }, "featured").q).toBe("serum");
    expect(parseListingParams({ q: "x".repeat(200) }, "featured").q).toHaveLength(80);
  });
});

describe("priceBounds", () => {
  it("maps each band to its range and leaves open ends as null", () => {
    expect(priceBounds("under-1000")).toEqual({ min: null, max: 999 });
    expect(priceBounds("1000-1999")).toEqual({ min: 1000, max: 1999 });
    expect(priceBounds("2000-plus")).toEqual({ min: 2000, max: null });
    expect(priceBounds(null)).toEqual({ min: null, max: null });
  });
});

describe("stockStatus", () => {
  it("reports out, low (five or fewer) and in stock", () => {
    expect(stockStatus(0)).toBe("out");
    expect(stockStatus(1)).toBe("low");
    expect(stockStatus(5)).toBe("low");
    expect(stockStatus(6)).toBe("in");
  });
});

describe("discountPercent", () => {
  it("rounds the saving against the struck-through price", () => {
    expect(discountPercent(990, 1200)).toBe(18);
  });

  it("is zero when there is no real saving", () => {
    expect(discountPercent(1200, null)).toBe(0);
    expect(discountPercent(1200, 1200)).toBe(0);
    expect(discountPercent(1300, 1200)).toBe(0);
  });
});

describe("listingHref", () => {
  const base = parseListingParams({}, "featured");

  it("leaves out defaults and page one", () => {
    expect(listingHref("/shop", base, "featured")).toBe("/shop");
  });

  it("keeps active filters and writes the sort only when it differs", () => {
    const params = parseListingParams(
      { step: "cleanse", stock: "1", sort: "newest", page: "2" },
      "featured",
    );
    expect(listingHref("/shop", params, "featured")).toBe(
      "/shop?step=cleanse&stock=1&sort=newest&page=2",
    );
  });

  it("applies overrides, such as the next page", () => {
    expect(listingHref("/shop", base, "featured", { page: 2 })).toBe("/shop?page=2");
  });
});
