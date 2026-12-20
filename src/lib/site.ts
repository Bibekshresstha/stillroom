export const SITE_NAME = "Stillroom";
export const SITE_TAGLINE = "Furniture for long dinners and slow mornings";
export const SITE_DESCRIPTION =
  "Solid wood dining tables, linen sofas and quiet storage, made to order. A headless Shopify storefront built with Next.js 16.";

export const REPO_URL = "https://github.com/Bibekshresstha/stillroom";
export const AUTHOR_URL = "https://sthbibek.com.np";
export const AUTHOR_NAME = "Bibek Shrestha";

/** Spread into page-level openGraph objects: Next.js replaces, not merges, the root one. */
export const OG_BASE = { siteName: SITE_NAME, locale: "en_US", type: "website" } as const;

/** Absolute origin for canonical URLs, sitemap and Open Graph. */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3101";
}
