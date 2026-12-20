import Image from "next/image";
import Link from "next/link";
import { buttonPrimary, buttonQuiet } from "@/components/ui/styles";
import { formatPriceRange } from "@/lib/money";
import type { ProductSummary } from "@/lib/shopify/types";

export function Hero({
  product,
  secondaryHref,
  secondaryLabel,
}: {
  product: ProductSummary | null;
  secondaryHref: string;
  secondaryLabel: string;
}) {
  // The in-use photograph (third image) carries the mood; fall back to the packshot.
  const image = product ? (product.images[2] ?? product.images[0]) : null;

  return (
    // data-motion="hero": doors and zoom run in CSS from first paint; the motion
    // engine adds SplitText lines and scroll parallax (src/lib/motion/engine.ts).
    <section className="shell pt-8 md:pt-12 lg:pt-16" aria-labelledby="hero-title" data-motion="hero">
      <div className="grid gap-10 md:grid-cols-12 md:gap-x-10">
        <div className="flex flex-col md:col-span-6 md:pt-4 lg:pb-10">
          <h1 id="hero-title" className="max-w-[11ch] font-display text-display" data-hero-title>
            Furniture for long dinners and slow mornings.
          </h1>
          <div className="mt-8 md:mt-auto md:pt-12">
            <p className="max-w-[36ch] text-lg leading-relaxed text-ink-soft">
              Solid wood tables, linen sofas and quiet storage, made to order in small batches.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/collections/all" className={buttonPrimary}>
                Shop all furniture
              </Link>
              <Link href={secondaryHref} className={buttonQuiet}>
                {secondaryLabel}
              </Link>
            </div>
          </div>
        </div>

        {product && image ? (
          <figure className="md:col-span-6">
            <div
              className="relative -mx-5 aspect-[4/5] overflow-hidden bg-paper-deep md:mx-0 md:aspect-auto md:h-[min(78vh,46rem)]"
              data-hero-frame
            >
              {/* zoom: CSS intro scale. drift: taller than the frame, moved on scroll. */}
              <div className="absolute inset-0" data-hero-zoom>
                <div className="absolute inset-x-0 -top-[8%] -bottom-[8%]" data-hero-drift>
                  <Image
                    src={image.url}
                    alt={`${product.title}, in use`}
                    fill
                    preload
                    fetchPriority="high"
                    sizes="(min-width: 1440px) 680px, (min-width: 768px) 48vw, 100vw"
                    className="object-cover"
                  />
                </div>
              </div>
              <span data-hero-door="left" aria-hidden="true" />
              <span data-hero-door="right" aria-hidden="true" />
            </div>
            <figcaption className="mt-3 flex items-baseline justify-between gap-4 text-sm" data-hero-caption>
              <Link
                href={`/products/${product.handle}`}
                className="text-ink underline decoration-stone underline-offset-4 hover:decoration-walnut"
              >
                {product.title}
              </Link>
              <span className="shrink-0 text-ink-soft tabular">
                {formatPriceRange(product.priceMin, product.priceMax)}
              </span>
            </figcaption>
          </figure>
        ) : null}
      </div>
    </section>
  );
}
