import type { ProductSummary, Variant } from "@/lib/shopify/types";

const usd = (amount: number) => ({ amount, currencyCode: "USD" });

export function variant(id: string, options: Record<string, string>, price = 100, available = true): Variant {
  return {
    id: `gid://shopify/ProductVariant/${id}`,
    title: Object.values(options).join(" / "),
    availableForSale: available,
    price: usd(price),
    compareAtPrice: null,
    selectedOptions: Object.entries(options).map(([name, value]) => ({ name, value })),
    sku: null,
  };
}

export function product(overrides: Partial<ProductSummary> & { handle: string }): ProductSummary {
  const variants = overrides.variants ?? [
    variant(`${overrides.handle}-1`, { "Wood Finish": "White Oak" }),
    variant(`${overrides.handle}-2`, { "Wood Finish": "Walnut" }),
    variant(`${overrides.handle}-3`, { "Wood Finish": "Ebonized Ash" }),
  ];
  const prices = variants.map((v) => v.price.amount);
  return {
    id: `gid://shopify/Product/${overrides.handle}`,
    title: overrides.handle,
    category: "Dining chairs",
    availableForSale: variants.some((v) => v.availableForSale),
    createdAt: "2026-01-01T00:00:00Z",
    priceMin: usd(Math.min(...prices)),
    priceMax: usd(Math.max(...prices)),
    images: [],
    options: [{ name: "Wood Finish", values: ["White Oak", "Walnut", "Ebonized Ash"] }],
    variants,
    ...overrides,
  };
}
