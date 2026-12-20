"use client";

import { useEffect, useId, useRef } from "react";
import { ChevronDownIcon } from "@/components/ui/icons";
import {
  listingHref,
  parseListingParams,
  SORT_OPTIONS,
  type ListingMode,
  type ListingParams,
  type SortId,
} from "@/lib/listing";
import { useListingNav } from "./listing-nav";

export function SortSelect({
  params,
  mode,
  pathname,
  extra,
}: {
  params: ListingParams;
  mode: ListingMode;
  pathname: string;
  extra?: Record<string, string>;
}) {
  const id = useId();
  const { navigate, currentSearch } = useListingNav();
  const select = useRef<HTMLSelectElement>(null);

  function choose(value: string) {
    // Start from any filter change still loading, so it isn't dropped.
    const latest = parseListingParams(currentSearch(), mode);
    navigate(listingHref(pathname, { ...latest, sort: value as SortId, page: 1 }, mode, extra));
  }

  // A sort picked on a slow phone before hydration changed the native select
  // but no handler saw it. Adopt it once React takes over.
  useEffect(() => {
    if (select.current && select.current.value !== params.sort) choose(select.current.value);
    // Runs once, on hydration; later changes come through onChange.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm text-ink-soft">
        Sort
      </label>
      <div className="relative">
        <select
          ref={select}
          id={id}
          value={params.sort}
          onChange={(e) => choose(e.target.value)}
          className="h-10 cursor-pointer appearance-none rounded-[3px] border border-stone bg-transparent py-0 pr-9 pl-3 text-[0.9375rem] text-ink"
          data-testid="sort-select"
        >
          {SORT_OPTIONS[mode].map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon size={16} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" />
      </div>
    </div>
  );
}
