import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { formatPriceRange } from "@/lib/money";
import type { ProductSummary } from "@/lib/shopify/types";
import { swatchColor } from "@/lib/swatches";

const TRANSPARENT_PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const OPTION_NOUNS: Record<string, string> = {
  "wood finish": "finishes",
  "leg finish": "finishes",
  "fabric texture": "fabrics",
  size: "sizes",
  configuration: "layouts",
};

function optionSummary(product: ProductSummary) {
  const option = product.options.find((o) => o.values.length > 1);
  if (!option) return null;
  const noun = OPTION_NOUNS[option.name.toLowerCase()] ?? "options";
  const swatches = option.values.map((v) => ({ value: v, color: swatchColor(v) }));
  return {
    label: `${option.values.length} ${noun}`,
    values: option.values,
    swatches: swatches.every((s) => s.color) ? swatches : null,
  };
}

type Props = {
  product: ProductSummary;
  sizes: string;
  /** Query string appended to the product link, e.g. "?wood-finish=walnut". */
  linkSearch?: string;
  /** First row of a listing: load eagerly. */
  eager?: boolean;
  headingLevel?: "h2" | "h3";
};

export function ProductCard({ product, sizes, linkSearch = "", eager = false, headingLevel = "h3" }: Props) {
  const [primary] = product.images;
  const alternate = product.images.length > 2 ? product.images[2] : product.images[1];
  const summary = optionSummary(product);
  const href = `/products/${product.handle}${linkSearch}`;
  const Heading = headingLevel;

  // The hover image only downloads on devices that can hover.
  const hover = alternate
    ? getImageProps({ src: alternate.url, alt: "", width: alternate.width, height: alternate.height, sizes }).props
    : null;

  return (
    <article className="group relative flex flex-col" data-motion="card">
      {/* Shares a name with the product page gallery, so the photo morphs between them. */}
      <ViewTransition name={`product-${product.handle}`} share="morph" default="none">
        <div className="relative aspect-[3/4] overflow-hidden bg-paper-deep">
          {/* Taller than the frame: the motion engine drifts it on scroll. */}
          <div className="absolute inset-x-0 -top-[4%] -bottom-[4%]" data-card-parallax>
            {primary ? (
              <div className="absolute inset-0" data-card-primary>
                <Image
                  src={primary.url}
                  alt=""
                  fill
                  sizes={sizes}
                  loading={eager ? "eager" : "lazy"}
                  fetchPriority={eager ? "high" : undefined}
                  className="object-cover"
                />
              </div>
            ) : null}
            {hover ? (
              <picture>
                <source media="(hover: hover) and (pointer: fine)" srcSet={hover.srcSet} sizes={hover.sizes} />
                <img
                  src={TRANSPARENT_PIXEL}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  width={hover.width}
                  height={hover.height}
                  className="absolute inset-0 size-full object-cover"
                  data-card-hover
                />
              </picture>
            ) : null}
          </div>
          {!product.availableForSale ? (
            <span className="absolute top-3 left-3 bg-paper px-2 py-0.5 text-xs text-ink">Sold out</span>
          ) : null}
        </div>
      </ViewTransition>

      <div className="mt-3.5 flex flex-col gap-1">
        {product.category ? <p className="text-[0.8125rem] smallcaps text-ink-soft">{product.category}</p> : null}
        <Heading className="text-[0.9375rem] leading-snug font-medium text-ink">
          {/* Full prefetch: the product page must render in the same commit for the photo to morph. */}
          <Link
            href={href}
            prefetch
            className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-walnut"
          >
            {product.title}
          </Link>
        </Heading>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[0.9375rem] text-ink tabular">{formatPriceRange(product.priceMin, product.priceMax)}</p>
          {summary ? (
            <p className="flex items-center gap-1.5 text-[0.8125rem] text-ink-soft">
              {summary.swatches ? (
                <span className="flex -space-x-1" aria-hidden="true">
                  {summary.swatches.map((s) => (
                    <span
                      key={s.value}
                      className="size-3 rounded-full ring-1 ring-paper"
                      style={{ backgroundColor: s.color }}
                    />
                  ))}
                </span>
              ) : null}
              <span>{summary.label}</span>
              <span className="sr-only">: {summary.values.join(", ")}</span>
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
