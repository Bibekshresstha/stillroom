import { describe, expect, it } from "vitest";
import { imageAlt, plainText, productCategory, toCollection, toProductSummary, type RawProductCard } from "./normalize";

const raw: RawProductCard = {
  id: "gid://shopify/Product/4474",
  handle: "walnut-dining-table-with-sculpted-base",
  title: "Walnut dining table with sculpted base ",
  productType: "The Communal Hearth",
  tags: ["the communal hearth", "dining tables"],
  availableForSale: true,
  createdAt: "2026-08-21T16:06:11Z",
  priceRange: {
    minVariantPrice: { amount: "17800.0", currencyCode: "USD" },
    maxVariantPrice: { amount: "17800.0", currencyCode: "USD" },
  },
  options: [{ name: "Wood Finish", optionValues: [{ name: "White Oak" }, { name: "Walnut" }] }],
  images: {
    nodes: [
      { url: "https://cdn.shopify.com/a.png", width: 768, height: 1344 },
      { url: "https://cdn.shopify.com/b.png", width: null, height: null },
    ],
  },
  variants: { nodes: [] },
};

describe("image alt text", () => {
  it("is built from the title and position, never the catalog's prompt text", () => {
    expect(imageAlt("Oak chair", 0, 3)).toBe("Oak chair");
    expect(imageAlt("Oak chair", 1, 3)).toBe("Oak chair, view 2 of 3");
    const summary = toProductSummary(raw, true);
    expect(summary.images.map((i) => i.alt)).toEqual([
      "Walnut Dining Table with Sculpted Base",
      "Walnut Dining Table with Sculpted Base, view 2 of 2",
    ]);
  });

  it("fills missing dimensions so next/image never gets NaN", () => {
    const summary = toProductSummary(raw, true);
    expect(summary.images[1]).toMatchObject({ width: 768, height: 1344 });
  });
});

describe("productCategory", () => {
  it("uses the descriptive tag on mock.shop, where productType repeats the collection", () => {
    expect(productCategory(raw, true)).toBe("Dining tables");
  });
  it("uses productType on real stores", () => {
    expect(productCategory({ productType: "dining tables", tags: ["sale"] }, false)).toBe("Dining tables");
  });
});

describe("toProductSummary", () => {
  it("trims and title-cases titles and hides Shopify's implicit Default Title option", () => {
    const summary = toProductSummary(
      { ...raw, options: [{ name: "Title", optionValues: [{ name: "Default Title" }] }] },
      false,
    );
    expect(summary.title).toBe("Walnut Dining Table with Sculpted Base");
    expect(summary.options).toEqual([]);
  });
});

describe("toCollection", () => {
  it("maps mock collection handles to room names", () => {
    const c = toCollection({
      id: "1",
      handle: "restful-sanctuaries",
      title: "Restful Sanctuaries",
      description: "",
      image: null,
    });
    expect(c.name).toBe("Bedroom");
    const other = toCollection({ id: "2", handle: "sale", title: "Winter sale", description: "", image: null });
    expect(other.name).toBe("Winter sale");
  });
});

describe("plainText", () => {
  it("strips tags, decodes basics and truncates on a word", () => {
    const html = "<p>Rich grain &amp; a sculpted base.</p><ul><li>Hand-selected walnut</li></ul>";
    expect(plainText(html)).toBe("Rich grain & a sculpted base. Hand-selected walnut.");
    expect(plainText("<ul><li>Solid oak</li><li>Hand finished</li></ul>")).toBe("Solid oak. Hand finished.");
    expect(plainText("one two three four", 12)).toBe("one two…");
  });
});
