import { parseMoney } from "../money";
import { roomName } from "../rooms";
import { sentenceCase, titleCase } from "../slug";
import type { Cart, Collection, PredictiveResult, Product, ProductSummary, ShopImage, Variant } from "./types";

/* Raw Storefront shapes (only the fields our documents select). */

type RawMoney = { amount: string; currencyCode: string };
type RawImage = { url: string; width: number | null; height: number | null };
type RawVariant = {
  id: string;
  title: string;
  availableForSale: boolean;
  sku: string | null;
  price: RawMoney;
  compareAtPrice: RawMoney | null;
  selectedOptions: { name: string; value: string }[];
};

export type RawProductCard = {
  id: string;
  handle: string;
  title: string;
  productType: string;
  tags: string[];
  availableForSale: boolean;
  createdAt: string;
  priceRange: { minVariantPrice: RawMoney; maxVariantPrice: RawMoney };
  options: { name: string; optionValues: { name: string }[] }[];
  images: { nodes: RawImage[] };
  variants: { nodes: RawVariant[] };
};

export type RawProduct = RawProductCard & {
  description: string;
  descriptionHtml: string;
  vendor: string;
  updatedAt: string;
  seo: { title: string | null; description: string | null };
  gallery: { nodes: RawImage[] };
  allVariants: { nodes: (RawVariant & { image?: { url: string } | null })[] };
  collections: { nodes: { handle: string; title: string }[] };
};

export type RawCollection = {
  id: string;
  handle: string;
  title: string;
  description: string;
  updatedAt?: string | null;
  image: RawImage | null;
};

export type RawCart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: { subtotalAmount: RawMoney };
  lines: {
    nodes: {
      id: string;
      quantity: number;
      cost: { amountPerQuantity: RawMoney; totalAmount: RawMoney };
      merchandise: {
        id: string;
        title: string;
        selectedOptions: { name: string; value: string }[];
        image: RawImage | null;
        product: { handle: string; title: string };
      };
    }[];
  };
};

export type RawPredictive = {
  products: {
    handle: string;
    title: string;
    priceRange: { minVariantPrice: RawMoney };
    featuredImage: RawImage | null;
  }[];
  collections: { handle: string; title: string }[];
};

/* Images */

// mock.shop photos are 768x1344; used when a store omits dimensions.
const FALLBACK_WIDTH = 768;
const FALLBACK_HEIGHT = 1344;

/**
 * Catalog alt text is unusable (photography prompts), so alt text is built
 * from the product title and the image position instead.
 */
export function imageAlt(title: string, index: number, total: number): string {
  if (total <= 1 || index === 0) return title;
  return `${title}, view ${index + 1} of ${total}`;
}

export function toImage(raw: RawImage, alt: string): ShopImage {
  return {
    url: raw.url,
    width: raw.width ?? FALLBACK_WIDTH,
    height: raw.height ?? FALLBACK_HEIGHT,
    alt,
  };
}

function toImages(raw: RawImage[], title: string): ShopImage[] {
  return raw.map((image, index) => toImage(image, imageAlt(title, index, raw.length)));
}

/* Products */

/**
 * The facet category. Real stores use productType. In the mock catalog
 * productType repeats the collection title, and the useful category
 * ("dining chairs") is the second tag.
 */
export function productCategory(raw: Pick<RawProductCard, "productType" | "tags">, isMock: boolean): string {
  if (isMock) {
    const tag = raw.tags.find((t) => t.toLowerCase() !== raw.productType.toLowerCase());
    if (tag) return sentenceCase(tag);
  }
  return raw.productType ? sentenceCase(raw.productType) : "";
}

function toVariant(raw: RawVariant): Variant {
  return {
    id: raw.id,
    title: raw.title,
    availableForSale: raw.availableForSale,
    sku: raw.sku,
    price: parseMoney(raw.price),
    compareAtPrice: raw.compareAtPrice ? parseMoney(raw.compareAtPrice) : null,
    selectedOptions: raw.selectedOptions,
  };
}

export function toProductSummary(raw: RawProductCard, isMock: boolean): ProductSummary {
  return {
    id: raw.id,
    handle: raw.handle,
    title: titleCase(raw.title),
    category: productCategory(raw, isMock),
    availableForSale: raw.availableForSale,
    createdAt: raw.createdAt,
    priceMin: parseMoney(raw.priceRange.minVariantPrice),
    priceMax: parseMoney(raw.priceRange.maxVariantPrice),
    images: toImages(raw.images.nodes, titleCase(raw.title)),
    options: raw.options
      // Shopify's implicit "Title: Default Title" option is not a real choice.
      .filter((o) => !(o.optionValues.length === 1 && o.optionValues[0]?.name === "Default Title"))
      .map((o) => ({ name: o.name, values: o.optionValues.map((v) => v.name) })),
    variants: raw.variants.nodes.map(toVariant),
  };
}

/** Strip tags and collapse whitespace; for meta descriptions. */
export function plainText(html: string, maxLength = 160): string {
  const text = html
    // Close each paragraph or list item as a sentence so items don't run together.
    .replace(/([^.!?:;\s])\s*<\/(p|li|h\d)>/gi, "$1. ")
    .replace(/<\/(p|li|h\d)>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength - 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

export function toProduct(raw: RawProduct, isMock: boolean): Product {
  const summary = toProductSummary(raw, isMock);
  const seoDescription = raw.seo.description?.includes("...")
    ? "" // mock.shop truncates HTML into the SEO field; rebuild it below.
    : (raw.seo.description ?? "");
  return {
    ...summary,
    images: toImages(raw.gallery.nodes, summary.title),
    variants: raw.allVariants.nodes.map(toVariant),
    description: raw.description,
    descriptionHtml: raw.descriptionHtml,
    vendor: raw.vendor,
    updatedAt: raw.updatedAt,
    seoTitle: raw.seo.title?.trim() ? titleCase(raw.seo.title) : summary.title,
    seoDescription: plainText(seoDescription || raw.descriptionHtml || raw.description),
    collections: raw.collections.nodes,
    variantsSharePhoto:
      raw.allVariants.nodes.length > 1 && new Set(raw.allVariants.nodes.map((v) => v.image?.url ?? "")).size === 1,
  };
}

/* Collections */

export function toCollection(raw: RawCollection): Collection {
  const name = roomName(raw.handle, raw.title);
  return {
    id: raw.id,
    handle: raw.handle,
    title: raw.title,
    name,
    description: raw.description,
    image: raw.image ? toImage(raw.image, name) : null,
    updatedAt: raw.updatedAt ?? null,
  };
}

/* Cart */

export function toCart(raw: RawCart): Cart {
  return {
    id: raw.id,
    checkoutUrl: raw.checkoutUrl,
    totalQuantity: raw.totalQuantity,
    subtotal: parseMoney(raw.cost.subtotalAmount),
    lines: raw.lines.nodes.map((line) => ({
      id: line.id,
      quantity: line.quantity,
      unitPrice: parseMoney(line.cost.amountPerQuantity),
      total: parseMoney(line.cost.totalAmount),
      merchandise: {
        id: line.merchandise.id,
        title: line.merchandise.title,
        selectedOptions: line.merchandise.selectedOptions,
        image: line.merchandise.image
          ? toImage(line.merchandise.image, titleCase(line.merchandise.product.title))
          : null,
        product: { ...line.merchandise.product, title: titleCase(line.merchandise.product.title) },
      },
    })),
  };
}

/* Predictive search */

export function toPredictive(raw: RawPredictive): PredictiveResult {
  return {
    products: raw.products.map((p) => ({
      handle: p.handle,
      title: titleCase(p.title),
      price: parseMoney(p.priceRange.minVariantPrice),
      image: p.featuredImage ? toImage(p.featuredImage, "") : null,
    })),
    collections: raw.collections.map((c) => ({ handle: c.handle, name: roomName(c.handle, c.title) })),
  };
}
