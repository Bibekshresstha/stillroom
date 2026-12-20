import { describe, expect, it } from "vitest";
import { product, variant } from "@/test/fixtures";
import {
  activeFilters,
  buildFacets,
  buildListing,
  collectionSortKey,
  filterProducts,
  listingHref,
  normalizeAgainstFacets,
  PAGE_SIZE,
  parseListingParams,
  productsSortKey,
  searchSortKey,
  sortProducts,
  toSearchParams,
  toStorefrontFilters,
} from "./listing";

const chair = product({ handle: "oak-chair", category: "Dining chairs" });
const table = product({
  handle: "walnut-table",
  category: "Dining tables",
  createdAt: "2026-03-01T00:00:00Z",
  variants: [variant("t1", { "Wood Finish": "Walnut" }, 3200)],
  options: [{ name: "Wood Finish", values: ["Walnut"] }],
});
const vase = product({
  handle: "sand-vase",
  category: "Vases",
  createdAt: "2026-02-01T00:00:00Z",
  variants: [variant("v1", { "Wood Finish": "White Oak" }, 79, false)],
  options: [{ name: "Wood Finish", values: ["White Oak"] }],
});
const all = [chair, table, vase];

describe("parseListingParams", () => {
  it("returns defaults for an empty query", () => {
    expect(parseListingParams({}, "collection")).toEqual({
      sort: "featured",
      available: false,
      min: null,
      max: null,
      types: [],
      options: {},
      page: 1,
    });
    expect(parseListingParams({}, "search").sort).toBe("relevance");
  });

  it("parses every supported param", () => {
    const params = parseListingParams(
      {
        sort: "price-desc",
        available: "1",
        min: "200",
        max: "1500.5",
        type: ["dining-chairs", "Dining Tables"],
        "wood-finish": "walnut,white-oak",
        page: "3",
      },
      "collection",
    );
    expect(params).toEqual({
      sort: "price-desc",
      available: true,
      min: 200,
      max: 1500.5,
      types: ["dining-chairs", "dining-tables"],
      options: { "wood-finish": ["walnut", "white-oak"] },
      page: 3,
    });
  });

  it("rejects bad values instead of throwing", () => {
    const params = parseListingParams(
      { sort: "cheapest", min: "-5", max: "abc", page: "999", utm_source: "news", available: "yes" },
      "collection",
    );
    expect(params.sort).toBe("featured");
    expect(params.min).toBeNull();
    expect(params.max).toBeNull();
    expect(params.page).toBe(20);
    expect(params.available).toBe(false);
    // utm_source has an underscore, so it is never treated as an option filter.
    expect(params.options).toEqual({});
  });

  it("swaps an inverted price range", () => {
    const params = parseListingParams({ min: "900", max: "100" }, "collection");
    expect([params.min, params.max]).toEqual([100, 900]);
  });

  it("only allows sorts the mode supports", () => {
    expect(parseListingParams({ sort: "newest" }, "search").sort).toBe("relevance");
    expect(parseListingParams({ sort: "relevance" }, "collection").sort).toBe("featured");
  });
});

describe("toSearchParams / listingHref", () => {
  it("round-trips through parseListingParams", () => {
    const raw = {
      sort: "price-asc",
      available: "1",
      min: "100",
      type: "vases",
      "wood-finish": ["walnut", "ebonized-ash"],
      page: "2",
    };
    const params = parseListingParams(raw, "collection");
    const qs = toSearchParams(params, "collection");
    const reparsed = parseListingParams(
      Object.fromEntries([...new Set(qs.keys())].map((k) => [k, qs.getAll(k)])),
      "collection",
    );
    expect(reparsed).toEqual(params);
  });

  it("omits defaults so the canonical URL stays clean", () => {
    expect(listingHref("/collections/all", parseListingParams({}, "collection"), "collection")).toBe(
      "/collections/all",
    );
    expect(listingHref("/search", parseListingParams({ sort: "relevance" }, "search"), "search", { q: "oak" })).toBe(
      "/search?q=oak",
    );
  });
});

describe("facets", () => {
  it("counts types, options, stock and price bounds from the unfiltered list", () => {
    const facets = buildFacets(all);
    expect(facets.total).toBe(3);
    expect(facets.inStock).toBe(2);
    expect(facets.price).toMatchObject({ min: 79, max: 3200, currencyCode: "USD" });
    expect(facets.price?.histogram.reduce((a, b) => a + b, 0)).toBe(facets.total);
    expect(facets.types.map((t) => [t.slug, t.count])).toEqual([
      ["dining-chairs", 1],
      ["dining-tables", 1],
      ["vases", 1],
    ]);
    expect(facets.options[0]?.slug).toBe("wood-finish");
    expect(facets.options[0]?.values.map((v) => [v.label, v.count])).toEqual([
      ["White Oak", 2],
      ["Walnut", 2],
      ["Ebonized Ash", 1],
    ]);
  });

  it("drops filters the listing doesn't have", () => {
    const params = parseListingParams(
      { type: ["vases", "sofas"], gclid: "abc", "wood-finish": ["walnut", "teak"] },
      "collection",
    );
    const normalized = normalizeAgainstFacets(params, buildFacets(all));
    expect(normalized.types).toEqual(["vases"]);
    expect(normalized.options).toEqual({ "wood-finish": ["walnut"] });
  });
});

describe("filtering and sorting", () => {
  const parse = (sp: Record<string, string | string[]>) => parseListingParams(sp, "collection");

  it("filters by availability, price overlap, type and option", () => {
    expect(filterProducts(all, parse({ available: "1" })).map((p) => p.handle)).toEqual(["oak-chair", "walnut-table"]);
    expect(filterProducts(all, parse({ max: "100" })).map((p) => p.handle)).toEqual(["oak-chair", "sand-vase"]);
    expect(filterProducts(all, parse({ min: "1000" })).map((p) => p.handle)).toEqual(["walnut-table"]);
    expect(filterProducts(all, parse({ type: "vases" })).map((p) => p.handle)).toEqual(["sand-vase"]);
    expect(filterProducts(all, parse({ "wood-finish": "walnut" })).map((p) => p.handle)).toEqual([
      "oak-chair",
      "walnut-table",
    ]);
  });

  it("requires an available variant in the chosen option when in-stock only is on", () => {
    expect(filterProducts(all, parse({ "wood-finish": "white-oak", available: "1" })).map((p) => p.handle)).toEqual([
      "oak-chair",
    ]);
  });

  it("sorts stably by price, date and title", () => {
    expect(sortProducts(all, "price-asc").map((p) => p.handle)).toEqual(["sand-vase", "oak-chair", "walnut-table"]);
    expect(sortProducts(all, "price-desc").map((p) => p.handle)).toEqual(["walnut-table", "oak-chair", "sand-vase"]);
    expect(sortProducts(all, "newest").map((p) => p.handle)).toEqual(["walnut-table", "sand-vase", "oak-chair"]);
    expect(sortProducts(all, "title-asc").map((p) => p.handle)).toEqual(["oak-chair", "sand-vase", "walnut-table"]);
    expect(sortProducts(all, "featured")).toEqual(all);
  });

  it("paginates with load more", () => {
    const many = Array.from({ length: 30 }, (_, i) => product({ handle: `p${i}` }));
    const first = buildListing(many, parse({}));
    expect(first.products).toHaveLength(PAGE_SIZE);
    expect(first.hasMore).toBe(true);
    const last = buildListing(many, parse({ page: "3" }));
    expect(last.products).toHaveLength(30);
    expect(last.hasMore).toBe(false);
    expect(last.total).toBe(30);
  });
});

describe("Storefront mapping", () => {
  it("maps sorts to each connection's sort keys", () => {
    expect(collectionSortKey("newest")).toEqual({ sortKey: "CREATED", reverse: true });
    expect(productsSortKey("newest")).toEqual({ sortKey: "CREATED_AT", reverse: true });
    expect(collectionSortKey("featured").sortKey).toBe("COLLECTION_DEFAULT");
    expect(searchSortKey("price-desc")).toEqual({ sortKey: "PRICE", reverse: true });
    expect(searchSortKey("relevance").sortKey).toBe("RELEVANCE");
  });

  it("builds ProductFilter input with display labels", () => {
    const facets = buildFacets(all);
    const params = normalizeAgainstFacets(
      parseListingParams(
        { available: "1", min: "50", type: "dining-tables", "wood-finish": "ebonized-ash" },
        "collection",
      ),
      facets,
    );
    expect(toStorefrontFilters(params, facets)).toEqual([
      { available: true },
      { price: { min: 50 } },
      { productType: "Dining tables" },
      { variantOption: { name: "Wood Finish", value: "Ebonized Ash" } },
    ]);
  });
});

describe("activeFilters", () => {
  it("lists chips with the params left after removing each one", () => {
    const facets = buildFacets(all);
    const params = normalizeAgainstFacets(
      parseListingParams({ min: "100", max: "500", "wood-finish": ["walnut", "white-oak"], page: "2" }, "collection"),
      facets,
    );
    const chips = activeFilters(params, facets, (n) => `$${n}`);
    expect(chips.map((c) => c.label)).toEqual(["$100 to $500", "Walnut", "White Oak"]);
    const walnut = chips[1];
    expect(walnut?.params.options).toEqual({ "wood-finish": ["white-oak"] });
    expect(walnut?.params.page).toBe(1);
  });
});
