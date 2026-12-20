import type { Product } from "./shopify/types";
import { numericId, selectionToSearch } from "./variants";

/** schema.org Product with one Offer per variant, plus a BreadcrumbList. */
export function productJsonLd(product: Product, origin: string, room: { name: string; href: string } | null) {
  const url = `${origin}/products/${product.handle}`;
  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.seoDescription,
    image: product.images.map((i) => i.url),
    brand: { "@type": "Brand", name: "Stillroom" },
    category: product.category || undefined,
    url,
    offers: product.variants.map((variant) => ({
      "@type": "Offer",
      sku: variant.sku ?? numericId(variant.id),
      name: variant.title,
      url: `${url}${selectionToSearch(product, variant.selectedOptions)}`,
      price: variant.price.amount.toFixed(2),
      priceCurrency: variant.price.currencyCode,
      availability: variant.availableForSale ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    })),
  };

  const crumbs = [
    { name: "Home", item: `${origin}/` },
    ...(room ? [{ name: room.name, item: `${origin}${room.href}` }] : []),
    { name: product.title, item: url },
  ];
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.item })),
  };

  return [productLd, breadcrumbLd];
}

/** JSON for a <script type="application/ld+json">, safe against "</script>" in data. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
