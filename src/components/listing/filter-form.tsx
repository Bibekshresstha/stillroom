"use client";

import type { ChangeEvent, FormEvent } from "react";
import { buttonQuiet } from "@/components/ui/styles";
import { defaultSort, type Facets, type ListingMode, type ListingParams } from "@/lib/listing";
import { formatMoney } from "@/lib/money";
import { swatchColor } from "@/lib/swatches";
import { useListingNav } from "./listing-nav";

type Props = {
  facets: Facets;
  params: ListingParams;
  mode: ListingMode;
  pathname: string;
  extra?: Record<string, string>;
  /** Unique per rendered copy (sidebar vs. phone sheet). */
  idPrefix: string;
};

const groupTitle = "smallcaps text-[0.9375rem] text-ink";
const checkboxRow =
  "flex min-h-10 cursor-pointer items-center gap-3 text-[0.9375rem] text-ink-soft hover:text-ink has-[:checked]:text-ink";
const checkbox = "size-4 shrink-0 accent-[var(--color-walnut)]";

function formToHref(form: HTMLFormElement, pathname: string): string {
  const data = new FormData(form);
  const qs = new URLSearchParams();
  for (const [key, value] of data.entries()) {
    if (typeof value === "string" && value.trim() !== "") qs.append(key, value.trim());
  }
  const query = qs.toString();
  return query ? `${pathname}?${query}` : pathname;
}

/**
 * A plain GET form: without JavaScript it submits and the server filters.
 * With JavaScript, checkbox changes apply at once and price applies on submit.
 */
export function FilterForm({ facets, params, mode, pathname, extra = {}, idPrefix }: Props) {
  const { navigate, currentSearch } = useListingNav();
  const currency = facets.price?.currencyCode ?? "USD";
  const price = (n: number) => formatMoney({ amount: n, currencyCode: currency });

  // The form's hidden sort input reflects the last render; a sort change that
  // is still loading wins over it.
  function hrefFrom(form: HTMLFormElement): string {
    const url = new URL(formToHref(form, pathname), window.location.href);
    const sort = currentSearch().sort;
    const latestSort = Array.isArray(sort) ? sort[0] : sort;
    if (latestSort && latestSort !== defaultSort(mode)) url.searchParams.set("sort", latestSort);
    else url.searchParams.delete("sort");
    return `${url.pathname}${url.search}`;
  }

  function onChange(event: ChangeEvent<HTMLFormElement>) {
    const target = event.target as unknown as HTMLInputElement;
    if (target.type === "number") return; // Price waits for Apply.
    navigate(hrefFrom(event.currentTarget));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(hrefFrom(event.currentTarget));
  }

  const typeFacet = facets.types.length > 1 ? facets.types : [];

  return (
    <form action={pathname} method="get" onChange={onChange} onSubmit={onSubmit} className="flex flex-col gap-8">
      {Object.entries(extra).map(([key, value]) => (
        <input key={key} type="hidden" name={key} value={value} />
      ))}
      {params.sort !== defaultSort(mode) ? <input type="hidden" name="sort" value={params.sort} /> : null}

      <fieldset>
        <legend className={groupTitle}>Availability</legend>
        <label className={`${checkboxRow} mt-2`}>
          <input type="checkbox" name="available" value="1" defaultChecked={params.available} className={checkbox} />
          In stock only
          <span className="ml-auto text-sm tabular">{facets.inStock}</span>
        </label>
      </fieldset>

      {facets.price ? (
        <fieldset>
          <legend className={groupTitle}>Price</legend>
          <div className="mt-3 flex items-end gap-2">
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-ink-soft" htmlFor={`${idPrefix}-min`}>
              From
              <input
                id={`${idPrefix}-min`}
                type="number"
                name="min"
                inputMode="numeric"
                min={0}
                step={1}
                defaultValue={params.min ?? ""}
                placeholder={String(facets.price.min)}
                className="h-11 w-full min-w-0 rounded-[3px] border border-stone bg-white/60 px-3 text-ink tabular placeholder:text-ink-soft/70"
              />
            </label>
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-ink-soft" htmlFor={`${idPrefix}-max`}>
              To
              <input
                id={`${idPrefix}-max`}
                type="number"
                name="max"
                inputMode="numeric"
                min={0}
                step={1}
                defaultValue={params.max ?? ""}
                placeholder={String(facets.price.max)}
                className="h-11 w-full min-w-0 rounded-[3px] border border-stone bg-white/60 px-3 text-ink tabular placeholder:text-ink-soft/70"
              />
            </label>
          </div>
          <p className="mt-2 text-sm text-ink-soft">
            {price(facets.price.min)} to {price(facets.price.max)} in this list
          </p>
          <button type="submit" className={`${buttonQuiet} mt-3 min-h-10 w-full`}>
            Apply price
          </button>
        </fieldset>
      ) : null}

      {typeFacet.length ? (
        <fieldset>
          <legend className={groupTitle}>Type</legend>
          <div className="mt-2 flex flex-col">
            {typeFacet.map((t) => (
              <label key={t.slug} className={checkboxRow}>
                <input
                  type="checkbox"
                  name="type"
                  value={t.slug}
                  defaultChecked={params.types.includes(t.slug)}
                  className={checkbox}
                />
                {t.label}
                <span className="ml-auto text-sm tabular">{t.count}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      {facets.options.map((option) => (
        <fieldset key={option.slug}>
          <legend className={groupTitle}>{option.name}</legend>
          <div className="mt-2 flex flex-col">
            {option.values.map((v) => {
              const color = swatchColor(v.label);
              return (
                <label key={v.slug} className={checkboxRow}>
                  <input
                    type="checkbox"
                    name={option.slug}
                    value={v.slug}
                    defaultChecked={params.options[option.slug]?.includes(v.slug) ?? false}
                    className={checkbox}
                  />
                  {color ? (
                    <span
                      className="size-3.5 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                  ) : null}
                  {v.label}
                  <span className="ml-auto text-sm tabular">{v.count}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      <noscript>
        <button type="submit" className={buttonQuiet}>
          Apply filters
        </button>
      </noscript>
    </form>
  );
}
