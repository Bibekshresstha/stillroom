import Link from "next/link";
import type { ReactNode } from "react";
import { ProductGrid } from "@/components/product/product-grid";
import { CloseIcon } from "@/components/ui/icons";
import { buttonQuiet, textLink } from "@/components/ui/styles";
import {
  activeFilters,
  clearedParams,
  hasActiveFilters,
  listingHref,
  PAGE_SIZE,
  type ListingMode,
  type ListingResult,
} from "@/lib/listing";
import { formatMoney } from "@/lib/money";
import { FilterForm } from "./filter-form";
import { FilterSheet } from "./filter-sheet";
import { ListingNavProvider, ListingResults } from "./listing-nav";
import { SortSelect } from "./sort-select";

type Props = {
  result: ListingResult;
  mode: ListingMode;
  pathname: string;
  /** Params that must survive filter changes (the search query). */
  extra?: Record<string, string>;
  empty?: ReactNode;
};

/** One option value per active option filter is carried into product links, so the PDP preselects it. */
function productLinkSearch(options: Record<string, string[]>): string {
  const qs = new URLSearchParams();
  for (const [key, values] of Object.entries(options)) if (values.length === 1 && values[0]) qs.set(key, values[0]);
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export function ListingView({ result, mode, pathname, extra, empty }: Props) {
  const { params, facets, products, total, hasMore } = result;
  const currency = facets.price?.currencyCode ?? "USD";
  const chips = activeFilters(params, facets, (n) => formatMoney({ amount: n, currencyCode: currency }));
  const formKey = listingHref(pathname, { ...params, page: 1 }, mode, extra);
  const filters = (prefix: string) => (
    <FilterForm
      key={`${prefix}${formKey}`}
      facets={facets}
      params={params}
      mode={mode}
      pathname={pathname}
      extra={extra}
      idPrefix={prefix}
    />
  );

  // Nothing to filter (an empty room, or a search with no hits): just the empty state.
  if (facets.total === 0) return <div className="mt-8 border-t border-stone pt-2">{empty}</div>;

  return (
    <ListingNavProvider>
      <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-stone py-3 md:mt-10">
        <div className="lg:hidden">
          <FilterSheet activeCount={chips.length} total={total}>
            {filters("sheet")}
          </FilterSheet>
        </div>
        {/* Phones: the count drops to its own line so filter and sort share one row. */}
        <p
          className="order-last basis-full text-sm text-ink-soft tabular sm:order-none sm:basis-auto"
          aria-live="polite"
          data-testid="result-count"
        >
          {total} {total === 1 ? "piece" : "pieces"}
        </p>
        <div className="ml-auto">
          <SortSelect params={params} mode={mode} pathname={pathname} extra={extra} />
        </div>
      </div>

      {chips.length ? (
        <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Active filters" role="group">
          {chips.map((chip) => (
            <Link
              key={chip.id}
              href={listingHref(pathname, chip.params, mode, extra)}
              scroll={false}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-stone bg-white/50 pr-2.5 pl-3.5 text-sm hover:border-ink"
              aria-label={`Remove filter: ${chip.label}`}
            >
              {chip.label}
              <CloseIcon size={14} />
            </Link>
          ))}
          <Link
            href={listingHref(pathname, clearedParams(params), mode, extra)}
            scroll={false}
            className={`${textLink} ml-2 text-sm`}
          >
            Clear all
          </Link>
        </div>
      ) : null}

      <div className="mt-8 grid gap-12 lg:grid-cols-[14rem_1fr] xl:grid-cols-[15rem_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          {filters("side")}
        </aside>

        <ListingResults>
          {/* Keeps the outline h1 > h2 > h3 (cards) for screen readers. */}
          <h2 className="sr-only">{mode === "search" ? "Search results" : "Pieces"}</h2>
          {products.length ? (
            <>
              <ProductGrid
                products={products}
                layout="listing"
                linkSearch={productLinkSearch(params.options)}
                label="Products"
              />
              <div className="mt-14 flex flex-col items-center gap-4">
                <p className="text-sm text-ink-soft tabular">
                  Showing {products.length} of {total}
                </p>
                {hasMore ? (
                  <Link
                    href={listingHref(pathname, { ...params, page: params.page + 1 }, mode, extra)}
                    scroll={false}
                    className={buttonQuiet}
                    data-testid="load-more"
                  >
                    Show {Math.min(PAGE_SIZE, total - products.length)} more
                  </Link>
                ) : null}
              </div>
            </>
          ) : hasActiveFilters(params) ? (
            <div className="flex flex-col items-start gap-4 py-10">
              <p className="font-display text-2xl">No pieces match these filters.</p>
              <p className="text-ink-soft">Remove a filter or widen the price range to see more.</p>
              <Link
                href={listingHref(pathname, clearedParams(params), mode, extra)}
                scroll={false}
                className={buttonQuiet}
              >
                Clear all filters
              </Link>
            </div>
          ) : (
            empty
          )}
        </ListingResults>
      </div>
    </ListingNavProvider>
  );
}
