import { describe, expect, it } from "vitest";
import { DEFAULT_API_VERSION, getStorefrontConfig, normalizeDomain } from "./config";

describe("getStorefrontConfig", () => {
  it("defaults to the furniture mock.shop catalog", () => {
    const config = getStorefrontConfig({});
    expect(config.endpoint).toBe("https://furniture.mock.shop/api");
    expect(config.isMock).toBe(true);
    expect(config.headers["X-Shopify-Storefront-Access-Token"]).toBe("public");
    expect(config.serverFilters).toBe(false);
  });

  it("uses /api for any *.mock.shop domain, ignoring the version", () => {
    expect(getStorefrontConfig({ SHOPIFY_STORE_DOMAIN: "mock.shop", SHOPIFY_API_VERSION: "2025-01" }).endpoint).toBe(
      "https://mock.shop/api",
    );
  });

  it("uses the versioned endpoint and token for a real store", () => {
    const config = getStorefrontConfig({
      SHOPIFY_STORE_DOMAIN: "https://Stillroom-Demo.myshopify.com/",
      SHOPIFY_STOREFRONT_TOKEN: "abc123",
      SHOPIFY_API_VERSION: "2026-07",
    });
    expect(config.endpoint).toBe("https://stillroom-demo.myshopify.com/api/2026-07/graphql.json");
    expect(config.headers["X-Shopify-Storefront-Access-Token"]).toBe("abc123");
    expect(config.isMock).toBe(false);
  });

  it("falls back to the default API version", () => {
    const config = getStorefrontConfig({ SHOPIFY_STORE_DOMAIN: "shop.example.com", SHOPIFY_STOREFRONT_TOKEN: "t" });
    expect(config.endpoint).toBe(`https://shop.example.com/api/${DEFAULT_API_VERSION}/graphql.json`);
  });

  it("requires a token for real stores", () => {
    expect(() => getStorefrontConfig({ SHOPIFY_STORE_DOMAIN: "shop.example.com" })).toThrow(/SHOPIFY_STOREFRONT_TOKEN/);
  });

  it("only enables server-side filters for real stores that opt in", () => {
    expect(getStorefrontConfig({ SHOPIFY_SERVER_FILTERS: "1" }).serverFilters).toBe(false);
    expect(
      getStorefrontConfig({
        SHOPIFY_STORE_DOMAIN: "a.myshopify.com",
        SHOPIFY_STOREFRONT_TOKEN: "t",
        SHOPIFY_SERVER_FILTERS: "1",
      }).serverFilters,
    ).toBe(true);
  });
});

describe("normalizeDomain", () => {
  it("strips protocol, path and case", () => {
    expect(normalizeDomain(" HTTPS://Shop.Example.com/collections/all ")).toBe("shop.example.com");
    expect(normalizeDomain(undefined)).toBe("");
  });
});
