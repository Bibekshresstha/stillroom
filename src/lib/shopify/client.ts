import "server-only";
import { getStorefrontConfig, type StorefrontConfig } from "./config";

export class StorefrontError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorefrontError";
  }
}

/**
 * Env vars are read by name (not via process.env[key]) so Next.js can include
 * their values in `use cache` keys.
 */
export function storefrontConfig(): StorefrontConfig {
  return getStorefrontConfig({
    SHOPIFY_STORE_DOMAIN: process.env.SHOPIFY_STORE_DOMAIN,
    SHOPIFY_STOREFRONT_TOKEN: process.env.SHOPIFY_STOREFRONT_TOKEN,
    SHOPIFY_API_VERSION: process.env.SHOPIFY_API_VERSION,
    SHOPIFY_SERVER_FILTERS: process.env.SHOPIFY_SERVER_FILTERS,
  });
}

type GraphQLResponse<T> = {
  data?: T;
  errors?: { message: string }[];
};

export async function storefront<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const config = storefrontConfig();
  let response: Response;
  try {
    response = await fetch(config.endpoint, {
      method: "POST",
      headers: config.headers,
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    throw new StorefrontError(
      `Storefront API request failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (!response.ok) {
    throw new StorefrontError(`Storefront API responded ${response.status} ${response.statusText}`);
  }

  const body = (await response.json()) as GraphQLResponse<T>;
  if (body.errors?.length) {
    throw new StorefrontError(body.errors.map((e) => e.message).join("; "));
  }
  if (!body.data) throw new StorefrontError("Storefront API returned no data");
  return body.data;
}
