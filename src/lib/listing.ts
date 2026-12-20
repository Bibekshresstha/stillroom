/**
 * Collection and search listings: URL params <-> filters, facets, sorting.
 *
 * Everything here is pure so it can be unit tested and shared by the server
 * (filtering) and the client (building filter URLs).
 *
 * URL shape (shareable, readable):
 *   ?sort=price-asc&available=1&min=200&max=1500&type=dining-chairs&wood-finish=walnut&page=2
 * Option filters use the option name's slug as the key, so a listing can be
 * linked as "/collections/all?wood-finish=walnut".
 */
import { slugify } from "./slug";
import { priceHistogram, priceScale } from "./price-scale";
import type { ProductSummary } from "./shopify/types";

export const PAGE_SIZE = 12;
const MAX_PAGE = 20;

export type SortId = "featured" | "relevance" | "price-asc" | "price-desc" | "newest" | "title-asc";
export type ListingMode = "collection" | "search";

export const SORT_OPTIONS: Record<ListingMode, { id: SortId; label: string }[]> = {
  collection: [
    { id: "featured", label: "Featured" },
    { id: "newest", label: "Newest" },
    { id: "price-asc", label: "Price, low to high" },
    { id: "price-desc", label: "Price, high to low" },
    { id: "title-asc", label: "Name, A to Z" },
  ],
  search: [
    { id: "relevance", label: "Best match" },
    { id: "price-asc", label: "Price, low to high" },
    { id: "price-desc", label: "Price, high to low" },
  ],
};

export function defaultSort(mode: ListingMode): SortId {
  return mode === "search" ? "relevance" : "featured";
}

export type ListingParams = {
  sort: SortId;
  available: boolean;
  min: number | null;
  max: number | null;
  /** Category slugs (OR). */
  types: string[];
  /** Option slug -> value slugs. OR within an option, AND across options. */
  options: Record<string, string[]>;
  page: number;
};

export type RawSearchParams = Record<string, string | string[] | undefined>;

/** Keys that are never option filters. */
const RESERVED = new Set(["sort", "available", "min", "max", "type", "page", "q", "variant"]);
const SLUG_KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function all(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

function first(value: string | string[] | undefined): string | undefined {
  return all(value)[0];
}

function parseAmount(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
}

function slugList(values: string[]): string[] {
  return [
    ...new Set(
      values
        .flatMap((v) => v.split(","))
        .map(slugify)
        .filter(Boolean),
    ),
  ].sort();
}

export function parseListingParams(sp: RawSearchParams, mode: ListingMode): ListingParams {
  const allowed = SORT_OPTIONS[mode].map((s) => s.id);
  const rawSort = first(sp.sort) as SortId | undefined;
  const sort = rawSort && allowed.includes(rawSort) ? rawSort : defaultSort(mode);

  const availableRaw = first(sp.available);
  const available = availableRaw === "1" || availableRaw === "true";

  let min = parseAmount(first(sp.min));
  let max = parseAmount(first(sp.max));
  if (min !== null && max !== null && min > max) [min, max] = [max, min];

  const pageRaw = Number.parseInt(first(sp.page) ?? "1", 10);
  const page = Number.isFinite(pageRaw) ? Math.min(Math.max(pageRaw, 1), MAX_PAGE) : 1;

  const options: Record<string, string[]> = {};
  for (const key of Object.keys(sp).sort()) {
    if (RESERVED.has(key) || !SLUG_KEY.test(key)) continue;
    const values = slugList(all(sp[key]));
    if (values.length) options[key] = values;
  }

  return { sort, available, min, max, types: slugList(all(sp.type)), options, page };
}

/** Canonical query string for a listing. Defaults are omitted. */
export function toSearchParams(
  params: ListingParams,
  mode: ListingMode,
  extra: Record<string, string> = {},
): URLSearchParams {
  const out = new URLSearchParams();
  for (const [key, value] of Object.entries(extra)) if (value) out.set(key, value);
  if (params.sort !== defaultSort(mode)) out.set("sort", params.sort);
  if (params.available) out.set("available", "1");
  if (params.min !== null) out.set("min", String(params.min));
  if (params.max !== null) out.set("max", String(params.max));
  for (const type of params.types) out.append("type", type);
  for (const key of Object.keys(params.options).sort()) {
    for (const value of params.options[key] ?? []) out.append(key, value);
  }
  if (params.page > 1) out.set("page", String(params.page));
  return out;
}

export function listingHref(
  pathname: string,
  params: ListingParams,
  mode: ListingMode,
  extra?: Record<string, string>,
): string {
  const qs = toSearchParams(params, mode, extra).toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/* --------------------------------------------------------------- Facets */

export type FacetValue = { slug: string; label: string; count: number };
export type OptionFacet = { name: string; slug: string; values: FacetValue[] };
export type Facets = {
  total: number;
  inStock: number;
  /** histogram: products per slice of the price slider (see price-scale.ts). */
  price: { min: number; max: number; currencyCode: string; histogram: number[] } | null;
  types: FacetValue[];
  options: OptionFacet[];
};

function bump(map: Map<string, FacetValue>, label: string) {
  const slug = slugify(label);
  if (!slug) return;
  const entry = map.get(slug);
  if (entry) entry.count += 1;
  else map.set(slug, { slug, label, count: 1 });
}

/** Facets are computed from the unfiltered list, so counts stay stable while filtering. */
export function buildFacets(products: ProductSummary[]): Facets {
  const types = new Map<string, FacetValue>();
  const options = new Map<string, { name: string; values: Map<string, FacetValue> }>();
  let min = Number.POSITIVE_INFINITY;
  let max = 0;
  let currencyCode = "USD";

  for (const product of products) {
    if (product.category) bump(types, product.category);
    min = Math.min(min, product.priceMin.amount);
    max = Math.max(max, product.priceMax.amount);
    currencyCode = product.priceMin.currencyCode;
    for (const option of product.options) {
      const slug = slugify(option.name);
      let group = options.get(slug);
      if (!group) {
        group = { name: option.name, values: new Map() };
        options.set(slug, group);
      }
      for (const value of new Set(option.values)) bump(group.values, value);
    }
  }

  return {
    total: products.length,
    inStock: products.filter((p) => p.availableForSale).length,
    price: products.length
      ? {
          min: Math.floor(min),
          max: Math.ceil(max),
          currencyCode,
          histogram: priceHistogram(
            products.map((p) => p.priceMin.amount),
            priceScale(Math.floor(min), Math.ceil(max)),
          ),
        }
      : null,
    types: [...types.values()].sort((a, b) => a.label.localeCompare(b.label)),
    options: [...options.entries()].map(([slug, group]) => ({
      name: group.name,
      slug,
      values: [...group.values.values()],
    })),
  };
}

/** Drop type and option values the current listing doesn't have (stale links, tracking params). */
export function normalizeAgainstFacets(params: ListingParams, facets: Facets): ListingParams {
  const typeSlugs = new Set(facets.types.map((t) => t.slug));
  const options: Record<string, string[]> = {};
  for (const [key, values] of Object.entries(params.options)) {
    const facet = facets.options.find((o) => o.slug === key);
    if (!facet) continue;
    const known = values.filter((v) => facet.values.some((fv) => fv.slug === v));
    if (known.length) options[key] = known;
  }
  return { ...params, types: params.types.filter((t) => typeSlugs.has(t)), options };
}

export function hasActiveFilters(params: ListingParams): boolean {
  return (
    params.available ||
    params.min !== null ||
    params.max !== null ||
    params.types.length > 0 ||
    Object.keys(params.options).length > 0
  );
}

/* ------------------------------------------------------- Filter + sort */

function matches(product: ProductSummary, params: ListingParams): boolean {
  if (params.available && !product.availableForSale) return false;
  if (params.min !== null && product.priceMax.amount < params.min) return false;
  if (params.max !== null && product.priceMin.amount > params.max) return false;
  if (params.types.length && !params.types.includes(slugify(product.category))) return false;

  for (const [optionSlug, valueSlugs] of Object.entries(params.options)) {
    const ok = product.variants.some(
      (variant) =>
        (!params.available || variant.availableForSale) &&
        variant.selectedOptions.some((o) => slugify(o.name) === optionSlug && valueSlugs.includes(slugify(o.value))),
    );
    if (!ok) return false;
  }
  return true;
}

export function filterProducts(products: ProductSummary[], params: ListingParams): ProductSummary[] {
  return products.filter((p) => matches(p, params));
}

/**
 * Stable local sort. The API already sorts; this guarantees the same order
 * whichever backend answered, and keeps API order for ties and "featured".
 */
export function sortProducts(products: ProductSummary[], sort: SortId): ProductSummary[] {
  const list = [...products];
  switch (sort) {
    case "price-asc":
      return list.sort((a, b) => a.priceMin.amount - b.priceMin.amount);
    case "price-desc":
      return list.sort((a, b) => b.priceMin.amount - a.priceMin.amount);
    case "newest":
      return list.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    case "title-asc":
      return list.sort((a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" }));
    default:
      return list;
  }
}

export type ListingResult = {
  params: ListingParams;
  facets: Facets;
  products: ProductSummary[];
  total: number;
  hasMore: boolean;
};

export function buildListing(all: ProductSummary[], rawParams: ListingParams): ListingResult {
  const facets = buildFacets(all);
  const params = normalizeAgainstFacets(rawParams, facets);
  const filtered = sortProducts(filterProducts(all, params), params.sort);
  const visible = filtered.slice(0, params.page * PAGE_SIZE);
  return {
    params,
    facets,
    products: visible,
    total: filtered.length,
    hasMore: filtered.length > visible.length,
  };
}

/* -------------------------------------------------- Storefront mapping */

type SortKeys = { sortKey: string; reverse: boolean };

export function collectionSortKey(sort: SortId): SortKeys {
  switch (sort) {
    case "price-asc":
      return { sortKey: "PRICE", reverse: false };
    case "price-desc":
      return { sortKey: "PRICE", reverse: true };
    case "newest":
      return { sortKey: "CREATED", reverse: true };
    case "title-asc":
      return { sortKey: "TITLE", reverse: false };
    default:
      return { sortKey: "COLLECTION_DEFAULT", reverse: false };
  }
}

export function productsSortKey(sort: SortId): SortKeys {
  switch (sort) {
    case "price-asc":
      return { sortKey: "PRICE", reverse: false };
    case "price-desc":
      return { sortKey: "PRICE", reverse: true };
    case "newest":
      return { sortKey: "CREATED_AT", reverse: true };
    case "title-asc":
      return { sortKey: "TITLE", reverse: false };
    default:
      return { sortKey: "BEST_SELLING", reverse: false };
  }
}

export function searchSortKey(sort: SortId): SortKeys {
  if (sort === "price-asc") return { sortKey: "PRICE", reverse: false };
  if (sort === "price-desc") return { sortKey: "PRICE", reverse: true };
  return { sortKey: "RELEVANCE", reverse: false };
}

export type StorefrontProductFilter =
  | { available: boolean }
  | { price: { min?: number; max?: number } }
  | { productType: string }
  | { variantOption: { name: string; value: string } };

/**
 * Storefront `ProductFilter` input for real stores (SHOPIFY_SERVER_FILTERS=1).
 * Labels come from the facets because Shopify filters on display values.
 */
export function toStorefrontFilters(params: ListingParams, facets: Facets): StorefrontProductFilter[] {
  const filters: StorefrontProductFilter[] = [];
  if (params.available) filters.push({ available: true });
  if (params.min !== null || params.max !== null) {
    filters.push({
      price: {
        ...(params.min !== null ? { min: params.min } : {}),
        ...(params.max !== null ? { max: params.max } : {}),
      },
    });
  }
  for (const slug of params.types) {
    const label = facets.types.find((t) => t.slug === slug)?.label;
    if (label) filters.push({ productType: label });
  }
  for (const [optionSlug, values] of Object.entries(params.options)) {
    const facet = facets.options.find((o) => o.slug === optionSlug);
    if (!facet) continue;
    for (const slug of values) {
      const value = facet.values.find((v) => v.slug === slug)?.label;
      if (value) filters.push({ variantOption: { name: facet.name, value } });
    }
  }
  return filters;
}

/* ---------------------------------------------------- Active filters */

export type ActiveFilter = { id: string; label: string; params: ListingParams };

/** Each active filter with the params that remain when it is removed (for chip links). */
export function activeFilters(
  params: ListingParams,
  facets: Facets,
  formatPrice: (n: number) => string,
): ActiveFilter[] {
  const base = { ...params, page: 1 };
  const out: ActiveFilter[] = [];
  if (params.available) out.push({ id: "available", label: "In stock", params: { ...base, available: false } });
  if (params.min !== null || params.max !== null) {
    const label =
      params.min !== null && params.max !== null
        ? `${formatPrice(params.min)} to ${formatPrice(params.max)}`
        : params.min !== null
          ? `${formatPrice(params.min)} and up`
          : `Up to ${formatPrice(params.max ?? 0)}`;
    out.push({ id: "price", label, params: { ...base, min: null, max: null } });
  }
  for (const slug of params.types) {
    const label = facets.types.find((t) => t.slug === slug)?.label ?? slug;
    out.push({ id: `type:${slug}`, label, params: { ...base, types: params.types.filter((t) => t !== slug) } });
  }
  for (const [key, values] of Object.entries(params.options)) {
    const facet = facets.options.find((o) => o.slug === key);
    for (const slug of values) {
      const value = facet?.values.find((v) => v.slug === slug)?.label ?? slug;
      const rest = values.filter((v) => v !== slug);
      const options = { ...params.options };
      if (rest.length) options[key] = rest;
      else delete options[key];
      out.push({ id: `${key}:${slug}`, label: value, params: { ...base, options } });
    }
  }
  return out;
}

export function clearedParams(params: ListingParams): ListingParams {
  return { sort: params.sort, available: false, min: null, max: null, types: [], options: {}, page: 1 };
}
