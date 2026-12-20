"use client";

import { useRef, type ChangeEvent, type FormEvent } from "react";
import { buttonQuiet } from "@/components/ui/styles";
import { defaultSort, type Facets, type ListingMode, type ListingParams } from "@/lib/listing";
import { swatchColor } from "@/lib/swatches";
import { useListingNav } from "./listing-nav";
import { PriceRange } from "./price-range";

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
 * A GET form, so every filter lives in the URL. Checkbox changes apply at
 * once and the price slider applies when a thumb is let go.
 */
export function FilterForm({ facets, params, mode, pathname, extra = {}, idPrefix }: Props) {
  const { navigate, currentSearch } = useListingNav();
  const form = useRef<HTMLFormElement>(null);

  // The form's hidden sort input reflects the last render; a sort change that
  // is still loading wins over it.
  function hrefFrom(el: HTMLFormElement, price?: { min: number | null; max: number | null }): string {
    const url = new URL(formToHref(el, pathname), window.location.href);
    const sort = currentSearch().sort;
    const latestSort = Array.isArray(sort) ? sort[0] : sort;
    if (latestSort && latestSort !== defaultSort(mode)) url.searchParams.set("sort", latestSort);
    else url.searchParams.delete("sort");
    if (price) {
      // The slider has no form fields; its values arrive here. A new price range starts at page 1.
      for (const key of ["min", "max"] as const) {
        const amount = price[key];
        if (amount === null) url.searchParams.delete(key);
        else url.searchParams.set(key, String(amount));
      }
      url.searchParams.delete("page");
    } else {
      // Keep the price already in the address (the slider's inputs aren't form fields).
      const latest = currentSearch();
      for (const key of ["min", "max"] as const) {
        const raw = latest[key];
        const amount = Array.isArray(raw) ? raw[0] : raw;
        if (amount) url.searchParams.set(key, amount);
      }
    }
    return `${url.pathname}${url.search}`;
  }

  function onChange(event: ChangeEvent<HTMLFormElement>) {
    const target = event.target as unknown as HTMLInputElement;
    // The price slider commits itself on release; the no-JS number fields never fire here.
    if (target.type === "range" || target.type === "number") return;
    navigate(hrefFrom(event.currentTarget));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(hrefFrom(event.currentTarget));
  }

  const typeFacet = facets.types.length > 1 ? facets.types : [];

  return (
    <form
      ref={form}
      action={pathname}
      method="get"
      onChange={onChange}
      onSubmit={onSubmit}
      className="flex flex-col gap-8"
    >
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
          <PriceRange
            idPrefix={idPrefix}
            bounds={facets.price}
            value={{ min: params.min, max: params.max }}
            onCommit={(min, max) => form.current && navigate(hrefFrom(form.current, { min, max }))}
          />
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
