import type { ProductSummary } from "@/lib/shopify/types";
import { ProductCard } from "./product-card";

const LAYOUTS = {
  /** Listing beside the filter sidebar. */
  listing: {
    grid: "grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3 lg:gap-y-14",
    sizes: "(min-width: 1024px) 26vw, (min-width: 640px) 45vw, 50vw",
    // The first row on desktop (three cards) is above the fold.
    eager: 3,
  },
  /** Full-width rows: home, recommendations. */
  row: {
    grid: "grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4",
    sizes: "(min-width: 1024px) 23vw, 50vw",
    eager: 0,
  },
} as const;

type Props = {
  products: ProductSummary[];
  layout?: keyof typeof LAYOUTS;
  linkSearch?: string;
  headingLevel?: "h2" | "h3";
  label?: string;
};

export function ProductGrid({ products, layout = "listing", linkSearch, headingLevel, label }: Props) {
  const config = LAYOUTS[layout];
  return (
    <ul className={config.grid} aria-label={label}>
      {products.map((product, index) => (
        <li key={product.id} className="flex flex-col">
          <ProductCard
            product={product}
            sizes={config.sizes}
            linkSearch={linkSearch}
            eager={index < config.eager}
            headingLevel={headingLevel}
          />
        </li>
      ))}
    </ul>
  );
}
