import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import shopifyImageLoader from "./image-loader";
import { sortRooms } from "./rooms";
import { slugify, titleCase } from "./slug";
import { serializeJsonLd } from "./structured-data";
import { tagsForTopic, verifyShopifyHmac } from "./webhook";

describe("shopifyImageLoader", () => {
  it("sets ?width= on Shopify CDN URLs and keeps existing params", () => {
    expect(shopifyImageLoader({ src: "https://cdn.shopify.com/s/files/a.png?v=14891009", width: 640 })).toBe(
      "https://cdn.shopify.com/s/files/a.png?v=14891009&width=640",
    );
    expect(shopifyImageLoader({ src: "https://cdn.shopify.com/a.png?width=100", width: 828 })).toBe(
      "https://cdn.shopify.com/a.png?width=828",
    );
  });
  it("leaves other hosts alone", () => {
    expect(shopifyImageLoader({ src: "https://example.com/a.png", width: 640 })).toBe("https://example.com/a.png");
  });
});

describe("slugify", () => {
  it("makes URL-safe, readable slugs", () => {
    expect(slugify("Ebonized Ash")).toBe("ebonized-ash");
    expect(slugify("Beds & accessories")).toBe("beds-accessories");
    expect(slugify("Bouclé")).toBe("boucle");
  });
});

describe("sortRooms", () => {
  it("orders known rooms first and keeps the rest in API order", () => {
    const sorted = sortRooms([
      { handle: "x" },
      { handle: "refined-work-environments" },
      { handle: "the-communal-hearth" },
    ]);
    expect(sorted.map((r) => r.handle)).toEqual(["the-communal-hearth", "refined-work-environments", "x"]);
  });
});

describe("serializeJsonLd", () => {
  it("cannot close the script tag early", () => {
    expect(serializeJsonLd({ name: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });
});

describe("Shopify webhooks", () => {
  const secret = "shhh";
  const body = JSON.stringify({ handle: "oak-timber-dining-chair" });
  const signature = createHmac("sha256", secret).update(body).digest("base64");

  it("accepts a valid signature and rejects others", () => {
    expect(verifyShopifyHmac(body, signature, secret)).toBe(true);
    expect(verifyShopifyHmac(body, signature, "wrong")).toBe(false);
    expect(verifyShopifyHmac(`${body} `, signature, secret)).toBe(false);
    expect(verifyShopifyHmac(body, null, secret)).toBe(false);
  });

  it("maps topics to the catalog's cache tags", () => {
    expect(tagsForTopic("products/update", { handle: "oak" })).toEqual(["products", "product:oak"]);
    expect(tagsForTopic("collections/update", { handle: "dining" })).toEqual([
      "collections",
      "products",
      "collection:dining",
    ]);
    expect(tagsForTopic("orders/create", {})).toEqual([]);
  });
});

describe("titleCase", () => {
  it("gives every product name the same style", () => {
    expect(titleCase("Walnut dining table with sculpted base")).toBe("Walnut Dining Table with Sculpted Base");
    expect(titleCase("Private Studio Suite With Designer Desk")).toBe("Private Studio Suite with Designer Desk");
    expect(titleCase("Handcrafted Ceramic Vase In Sand Glaze")).toBe("Handcrafted Ceramic Vase in Sand Glaze");
  });

  it("keeps acronyms and capitalises a first or last minor word", () => {
    expect(titleCase("NZ wool runner")).toBe("NZ Wool Runner");
    expect(titleCase("the table to sit at")).toBe("The Table to Sit At");
  });
});
