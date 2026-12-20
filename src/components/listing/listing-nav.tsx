"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useEffect, useRef, useTransition, type ReactNode } from "react";
import type { RawSearchParams } from "@/lib/listing";

/**
 * Filter and sort changes navigate inside one transition, so the current
 * results stay on screen (dimmed) until the new ones arrive.
 *
 * Changes made in quick succession must build on each other: a sort picked
 * while a filter is still loading starts from the address that filter is
 * heading to, not from the page as it was last rendered (which would drop it).
 */
type ListingNav = {
  navigate: (href: string) => void;
  /** Search params of the navigation in flight, or of the current page. */
  currentSearch: () => RawSearchParams;
  isPending: boolean;
};

const ListingNavContext = createContext<ListingNav>({
  navigate: () => {},
  currentSearch: () => ({}),
  isPending: false,
});

export function ListingNavProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const inFlight = useRef<string | null>(null);

  // Once a navigation lands, the address bar is the truth again (this also
  // keeps Back and Forward from being undone by a stale pending address).
  useEffect(() => {
    if (!isPending) inFlight.current = null;
  }, [isPending]);

  const navigate = (href: string) => {
    inFlight.current = href;
    startTransition(() => router.push(href, { scroll: false }));
  };

  const currentSearch = (): RawSearchParams => {
    const url = new URL(inFlight.current ?? window.location.href, window.location.href);
    const out: RawSearchParams = {};
    for (const [key, value] of url.searchParams) {
      const prev = out[key];
      out[key] = prev === undefined ? value : Array.isArray(prev) ? [...prev, value] : [prev, value];
    }
    return out;
  };

  return <ListingNavContext value={{ navigate, currentSearch, isPending }}>{children}</ListingNavContext>;
}

export function useListingNav() {
  return use(ListingNavContext);
}

export function ListingResults({ children }: { children: ReactNode }) {
  const { isPending } = useListingNav();
  return (
    <div
      aria-busy={isPending}
      className="transition-opacity duration-200 data-[pending=true]:opacity-50"
      data-pending={isPending}
      data-testid="listing-results"
    >
      {children}
    </div>
  );
}
