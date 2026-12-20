import type { MetadataRoute } from "next";
import { ALL_HANDLE } from "@/lib/rooms";
import { getCollections, getProductHandles } from "@/lib/shopify/catalog";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = siteUrl();
  const [collections, products] = await Promise.all([getCollections(), getProductHandles()]);
  return [
    { url: `${origin}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${origin}/collections/${ALL_HANDLE}`, changeFrequency: "weekly", priority: 0.8 },
    ...collections.map((c) => ({
      url: `${origin}/collections/${c.handle}`,
      lastModified: c.updatedAt ?? undefined,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...products.map((p) => ({
      url: `${origin}/products/${p.handle}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
