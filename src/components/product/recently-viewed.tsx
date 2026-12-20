"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { formatMoney } from "@/lib/money";
import type { Money, ShopImage } from "@/lib/shopify/types";

export type RecentItem = { handle: string; title: string; price: Money; image: ShopImage | null };

const KEY = "stillroom:recently-viewed";
const LIMIT = 8;
const EVENT = "stillroom:recently-viewed";

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVENT, onChange);
  };
}

function read(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null; // Storage blocked (private mode, policies).
  }
}

function parse(raw: string | null): RecentItem[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? (value as RecentItem[]).filter((i) => i && typeof i.handle === "string") : [];
  } catch {
    return [];
  }
}

/** Records the current product. Renders nothing. */
export function RecordView({ item }: { item: RecentItem }) {
  useEffect(() => {
    const next = [item, ...parse(read()).filter((i) => i.handle !== item.handle)].slice(0, LIMIT);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(EVENT));
    } catch {
      // Ignore: recently viewed is a convenience.
    }
  }, [item]);
  return null;
}

export function RecentlyViewed({ excludeHandle }: { excludeHandle?: string }) {
  // Server snapshot is null, so the section only appears after hydration (below the fold).
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const items = useMemo(
    () =>
      parse(raw)
        .filter((i) => i.handle !== excludeHandle)
        .slice(0, 4),
    [raw, excludeHandle],
  );

  if (!items.length) return null;

  return (
    <section className="shell mt-20 md:mt-28" aria-labelledby="recent-title">
      <h2 id="recent-title" className="border-b border-stone pb-4 font-display text-title">
        Recently viewed
      </h2>
      <ul className="mt-8 grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2 md:grid-cols-4 md:gap-y-8">
        {items.map((item) => (
          <li key={item.handle}>
            <Link href={`/products/${item.handle}`} className="group flex gap-4 md:flex-col md:gap-3">
              <span className="relative block aspect-[3/4] w-20 shrink-0 overflow-hidden bg-paper-deep md:w-full">
                {item.image ? (
                  <Image
                    src={item.image.url}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 22vw, 80px"
                    className="object-cover"
                  />
                ) : null}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[0.9375rem] leading-snug group-hover:text-walnut-deep">{item.title}</span>
                <span className="text-sm text-ink-soft tabular">{formatMoney(item.price)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
