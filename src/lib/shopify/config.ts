/**
 * Storefront API endpoint selection.
 *
 * Pure and environment-agnostic so it can be unit tested: callers pass the
 * env values in. mock.shop exposes a token-less mirror of the Storefront API at
 * `https://<domain>/api`; a real Shopify store uses the versioned endpoint and
 * needs a Storefront access token.
 */

export const DEFAULT_STORE_DOMAIN = "furniture.mock.shop";
export const DEFAULT_API_VERSION = "2026-10";

export type StorefrontEnv = {
  SHOPIFY_STORE_DOMAIN?: string;
  SHOPIFY_STOREFRONT_TOKEN?: string;
  SHOPIFY_API_VERSION?: string;
  SHOPIFY_SERVER_FILTERS?: string;
};

export type StorefrontConfig = {
  domain: string;
  apiVersion: string;
  endpoint: string;
  headers: Record<string, string>;
  /** True for any *.mock.shop domain. Used to switch on catalog workarounds. */
  isMock: boolean;
  /**
   * Send Storefront `filters` to collection queries. mock.shop ignores them,
   * so the default is off for mock and opt-in for real stores.
   */
  serverFilters: boolean;
};

export function normalizeDomain(raw: string | undefined): string {
  if (!raw) return "";
  return raw
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .toLowerCase();
}

export function isMockShopDomain(domain: string): boolean {
  return domain === "mock.shop" || domain.endsWith(".mock.shop");
}

export function getStorefrontConfig(env: StorefrontEnv): StorefrontConfig {
  const domain = normalizeDomain(env.SHOPIFY_STORE_DOMAIN) || DEFAULT_STORE_DOMAIN;
  const apiVersion = env.SHOPIFY_API_VERSION?.trim() || DEFAULT_API_VERSION;
  const token = env.SHOPIFY_STOREFRONT_TOKEN?.trim();
  const isMock = isMockShopDomain(domain);

  if (!isMock && !token) {
    throw new Error(
      `SHOPIFY_STOREFRONT_TOKEN is required for ${domain}. Create a Storefront API token in the Headless channel and add it to your environment.`,
    );
  }

  const endpoint = isMock ? `https://${domain}/api` : `https://${domain}/api/${apiVersion}/graphql.json`;

  return {
    domain,
    apiVersion,
    endpoint,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      // mock.shop only resolves metafields when this header is present.
      "X-Shopify-Storefront-Access-Token": token || "public",
    },
    isMock,
    serverFilters: !isMock && env.SHOPIFY_SERVER_FILTERS === "1",
  };
}
