import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  buildFacets,
  buildListing,
  collectionSortKey,
  normalizeAgainstFacets,
  productsSortKey,
  searchSortKey,
  toStorefrontFilters,
  type ListingParams,
  type ListingResult,
  type SortId,
  type StorefrontProductFilter,
} from "../listing";
import { ALL_HANDLE, sortRooms } from "../rooms";
import { storefront, storefrontConfig } from "./client";
import {
  toCollection,
  toPredictive,
  toProduct,
  toProductSummary,
  type RawCollection,
  type RawPredictive,
  type RawProduct,
  type RawProductCard,
} from "./normalize";
import {
  COLLECTION_PRODUCTS_QUERY,
  COLLECTION_QUERY,
  COLLECTIONS_QUERY,
  PREDICTIVE_SEARCH_QUERY,
  PRODUCT_HANDLES_QUERY,
  PRODUCT_QUERY,
  PRODUCTS_QUERY,
  RECOMMENDATIONS_QUERY,
  SEARCH_QUERY,
} from "./queries";
import type { Collection, PredictiveResult, Product, ProductSummary } from "./types";

/**
 * Catalog reads. Every function is a `use cache` scope with an explicit
 * lifetime and tags, so pages built from them land in the static shell and
 * a Shopify webhook can invalidate them by tag (see /api/revalidate).
 */

export const TAGS = {
  collections: "collections",
  products: "products",
  collection: (handle: string) => `collection:${handle}`,
  product: (handle: string) => `product:${handle}`,
};

/** Upper bound for one listing request; in-memory filtering covers this many. */
const LISTING_LIMIT = 100;

export const ALL_COLLECTION: Collection = {
  id: "all",
  handle: ALL_HANDLE,
  title: "All furniture",
  name: "All furniture",
  description: "Every piece in the Stillroom catalog, from dining tables to desk storage.",
  image: null,
  updatedAt: null,
};

export async function getCollections(): Promise<Collection[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.collections);
  const data = await storefront<{ collections: { nodes: RawCollection[] } }>(COLLECTIONS_QUERY);
  return sortRooms(data.collections.nodes.map(toCollection));
}

export async function getCollection(handle: string): Promise<Collection | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.collections, TAGS.collection(handle));
  if (handle === ALL_HANDLE) return ALL_COLLECTION;
  const data = await storefront<{ collection: RawCollection | null }>(COLLECTION_QUERY, { handle });
  return data.collection ? toCollection(data.collection) : null;
}

async function getAllProducts(sort: SortId): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  const { isMock } = storefrontConfig();
  const { sortKey, reverse } = productsSortKey(sort);
  const data = await storefront<{ products: { nodes: RawProductCard[] } }>(PRODUCTS_QUERY, {
    first: LISTING_LIMIT,
    sortKey,
    reverse,
  });
  return data.products.nodes.map((p) => toProductSummary(p, isMock));
}

/**
 * Products of a collection, sorted by the API. `filters` is only sent to real
 * stores (mock.shop ignores it); the in-memory filter in buildListing then
 * acts as a no-op guard.
 */
export async function getCollectionProducts(
  handle: string,
  sort: SortId,
  filters: StorefrontProductFilter[] = [],
): Promise<ProductSummary[] | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products, TAGS.collection(handle));
  const { isMock } = storefrontConfig();

  // Real stores have a built-in "all" collection; mock.shop doesn't.
  if (handle === ALL_HANDLE && isMock) return getAllProducts(sort);

  const { sortKey, reverse } = collectionSortKey(sort);
  const data = await storefront<{ collection: { products: { nodes: RawProductCard[] } } | null }>(
    COLLECTION_PRODUCTS_QUERY,
    { handle, first: LISTING_LIMIT, sortKey, reverse, filters: filters.length ? filters : null },
  );
  if (!data.collection) return handle === ALL_HANDLE ? getAllProducts(sort) : null;
  return data.collection.products.nodes.map((p) => toProductSummary(p, isMock));
}

/** Facets come from the unfiltered list; results from the filtered one when the store supports it. */
export async function getCollectionListing(handle: string, params: ListingParams): Promise<ListingResult | null> {
  const all = await getCollectionProducts(handle, params.sort);
  if (!all) return null;
  const { serverFilters } = storefrontConfig();
  if (!serverFilters) return buildListing(all, params);

  const facets = buildFacets(all);
  const filters = toStorefrontFilters(normalizeAgainstFacets(params, facets), facets);
  if (!filters.length) return buildListing(all, params);
  const filtered = (await getCollectionProducts(handle, params.sort, filters)) ?? [];
  return { ...buildListing(filtered, params), facets };
}

export async function getProduct(handle: string): Promise<Product | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products, TAGS.product(handle));
  const { isMock } = storefrontConfig();
  const data = await storefront<{ product: RawProduct | null }>(PRODUCT_QUERY, { handle });
  return data.product ? toProduct(data.product, isMock) : null;
}

export async function getProductHandles(): Promise<{ handle: string; updatedAt: string }[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  const data = await storefront<{ products: { nodes: { handle: string; updatedAt: string }[] } }>(
    PRODUCT_HANDLES_QUERY,
  );
  return data.products.nodes;
}

export async function getRecommendations(handle: string, limit = 4): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products, TAGS.product(handle));
  const { isMock } = storefrontConfig();
  const data = await storefront<{ productRecommendations: RawProductCard[] | null }>(RECOMMENDATIONS_QUERY, { handle });
  return (data.productRecommendations ?? [])
    .filter((p) => p.handle !== handle)
    .slice(0, limit)
    .map((p) => toProductSummary(p, isMock));
}

/** Two pieces from each room, interleaved, so the home page shows range. */
export async function getFeaturedProducts(perRoom = 2): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products, TAGS.collections);
  const rooms = (await getCollections()).slice(0, 4);
  const lists = await Promise.all(
    rooms.map(async (room) => (await getCollectionProducts(room.handle, "featured")) ?? []),
  );
  const featured: ProductSummary[] = [];
  for (let i = 0; i < perRoom; i++) {
    for (const list of lists) {
      const product = list[i];
      if (product && !featured.some((p) => p.id === product.id)) featured.push(product);
    }
  }
  return featured;
}

export function normalizeQuery(q: string | undefined): string {
  return (q ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
}

export async function searchProducts(query: string, sort: SortId): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  if (!query) return [];
  const { isMock } = storefrontConfig();
  const { sortKey, reverse } = searchSortKey(sort);
  const data = await storefront<{ search: { nodes: (RawProductCard | Record<string, never>)[] } }>(SEARCH_QUERY, {
    query,
    first: LISTING_LIMIT,
    sortKey,
    reverse,
  });
  return data.search.nodes.filter((n): n is RawProductCard => "handle" in n).map((p) => toProductSummary(p, isMock));
}

export async function predictiveSearch(query: string): Promise<PredictiveResult> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  if (query.length < 2) return { products: [], collections: [] };
  const data = await storefront<{ predictiveSearch: RawPredictive | null }>(PREDICTIVE_SEARCH_QUERY, {
    query,
  });
  return data.predictiveSearch ? toPredictive(data.predictiveSearch) : { products: [], collections: [] };
}
