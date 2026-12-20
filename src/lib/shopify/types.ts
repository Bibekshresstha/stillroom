/** Domain types used by the UI. Raw Storefront shapes stay in normalize.ts. */

export type Money = {
  amount: number;
  currencyCode: string;
};

export type ShopImage = {
  url: string;
  width: number;
  height: number;
  alt: string;
};

export type SelectedOption = {
  name: string;
  value: string;
};

export type ProductOption = {
  name: string;
  values: string[];
};

export type Variant = {
  id: string;
  title: string;
  availableForSale: boolean;
  price: Money;
  compareAtPrice: Money | null;
  selectedOptions: SelectedOption[];
  sku: string | null;
};

export type ProductSummary = {
  id: string;
  handle: string;
  title: string;
  /** Human category used for the "Type" facet (see normalize.ts). */
  category: string;
  availableForSale: boolean;
  createdAt: string;
  priceMin: Money;
  priceMax: Money;
  images: ShopImage[];
  options: ProductOption[];
  variants: Variant[];
};

export type Product = ProductSummary & {
  description: string;
  descriptionHtml: string;
  seoTitle: string;
  seoDescription: string;
  vendor: string;
  updatedAt: string;
  collections: { handle: string; title: string }[];
  /** Every variant shows the same photo, so the gallery can't show the chosen option. */
  variantsSharePhoto: boolean;
};

export type Collection = {
  id: string;
  handle: string;
  title: string;
  /** Display name, e.g. "Dining" for the-communal-hearth. */
  name: string;
  description: string;
  image: ShopImage | null;
  updatedAt: string | null;
};

export type CartLine = {
  id: string;
  quantity: number;
  unitPrice: Money;
  total: Money;
  merchandise: {
    id: string;
    title: string;
    selectedOptions: SelectedOption[];
    image: ShopImage | null;
    product: { handle: string; title: string };
  };
};

export type Cart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  subtotal: Money;
  lines: CartLine[];
};

export type CartActionResult = { ok: true; cart: Cart } | { ok: false; message: string };

export type PredictiveResult = {
  products: {
    handle: string;
    title: string;
    price: Money;
    image: ShopImage | null;
  }[];
  collections: { handle: string; name: string }[];
};
