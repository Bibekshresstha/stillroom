/**
 * Variant selection <-> URL. A product URL reads like
 * /products/walnut-dining-table-with-sculpted-base?wood-finish=walnut
 * and Shopify-style ?variant=<id> links resolve too.
 */
import { slugify } from "./slug";
import type { ProductSummary, SelectedOption, Variant } from "./shopify/types";

export type Selection = Record<string, string>;

type ParamsLike = { get(name: string): string | null };

/** "gid://shopify/ProductVariant/24641" -> "24641" */
export function numericId(gid: string): string {
  return gid.slice(gid.lastIndexOf("/") + 1);
}

export function selectionOf(variant: Pick<Variant, "selectedOptions">): Selection {
  return Object.fromEntries(variant.selectedOptions.map((o) => [o.name, o.value]));
}

export function findVariant(product: Pick<ProductSummary, "variants">, selection: Selection): Variant | undefined {
  return product.variants.find((variant) => variant.selectedOptions.every((o) => selection[o.name] === o.value));
}

export function defaultVariant(product: Pick<ProductSummary, "variants">): Variant | undefined {
  return product.variants.find((v) => v.availableForSale) ?? product.variants[0];
}

/**
 * Resolve the selected variant from URL params. Unknown or partial values fall
 * back to the default variant's value for that option, so a URL can never
 * select a combination that doesn't exist.
 */
export function resolveVariant(
  product: Pick<ProductSummary, "variants" | "options">,
  params: ParamsLike,
): Variant | undefined {
  const fallback = defaultVariant(product);
  if (!fallback) return undefined;

  const byId = params.get("variant");
  if (byId) {
    const match = product.variants.find((v) => v.id === byId || numericId(v.id) === byId);
    if (match) return match;
  }

  const selection = selectionOf(fallback);
  let touched = false;
  for (const option of product.options) {
    const wanted = params.get(slugify(option.name));
    if (!wanted) continue;
    const value = option.values.find((v) => slugify(v) === slugify(wanted));
    if (value) {
      selection[option.name] = value;
      touched = true;
    }
  }
  if (!touched) return fallback;
  return findVariant(product, selection) ?? fallback;
}

/** Query string for a selection; empty for single-variant products. */
export function selectionToSearch(product: Pick<ProductSummary, "options">, selectedOptions: SelectedOption[]): string {
  const params = new URLSearchParams();
  for (const option of product.options) {
    if (option.values.length < 2) continue;
    const value = selectedOptions.find((o) => o.name === option.name)?.value;
    if (value) params.set(slugify(option.name), slugify(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

/** Query string for a cart line's options ("?wood-finish=walnut"). */
export function selectedOptionsToSearch(selectedOptions: SelectedOption[]): string {
  const params = new URLSearchParams();
  for (const o of selectedOptions) {
    if (o.value !== "Default Title") params.set(slugify(o.name), slugify(o.value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export type OptionValueState = { value: string; exists: boolean; available: boolean };

/** For a picker: would choosing `value` for `optionName` (keeping the rest) land on a buyable variant? */
export function optionValueStates(
  product: Pick<ProductSummary, "variants" | "options">,
  selection: Selection,
  optionName: string,
): OptionValueState[] {
  const option = product.options.find((o) => o.name === optionName);
  if (!option) return [];
  return option.values.map((value) => {
    const variant = findVariant(product, { ...selection, [optionName]: value });
    return { value, exists: Boolean(variant), available: Boolean(variant?.availableForSale) };
  });
}
