import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ListingView } from "@/components/listing/listing-view";
import { SearchIcon } from "@/components/ui/icons";
import { ListingSkeleton } from "@/components/ui/skeletons";
import { buttonPrimary, textLink } from "@/components/ui/styles";
import { buildListing, parseListingParams } from "@/lib/listing";
import { getCollections, normalizeQuery, searchProducts } from "@/lib/shopify/catalog";

export const metadata: Metadata = {
  title: "Search",
  description: "Search the Stillroom catalog by piece, material or room.",
  // Result pages are thin and endless; keep them out of the index.
  robots: { index: false, follow: true },
  alternates: { canonical: "/search" },
};

const SUGGESTIONS = ["walnut", "oak", "linen", "chair", "desk"];

async function Suggestions() {
  const rooms = await getCollections();
  return (
    <div className="flex flex-col gap-3 text-[0.9375rem]">
      <p className="text-ink-soft">Try a material or a piece:</p>
      <ul className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <li key={s}>
            <Link
              href={`/search?q=${s}`}
              className="inline-flex h-9 items-center rounded-full border border-stone px-3.5 hover:border-ink"
            >
              {s}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-ink-soft">
        Or browse a room:{" "}
        {rooms.map((room, i) => (
          <span key={room.handle}>
            <Link href={`/collections/${room.handle}`} className={textLink}>
              {room.name}
            </Link>
            {i < rooms.length - 1 ? ", " : "."}
          </span>
        ))}
      </p>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  const q = normalizeQuery(raw);
  const params = parseListingParams(sp, "search");
  const products = await searchProducts(q, params.sort);
  const result = buildListing(products, params);

  return (
    <>
      <h1 className="font-display text-headline">{q ? <>Results for &ldquo;{q}&rdquo;</> : "Search the catalog"}</h1>

      <form action="/search" method="get" role="search" className="mt-6 flex max-w-xl gap-2" key={q}>
        <label htmlFor="search-page-input" className="sr-only">
          Search furniture
        </label>
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft" />
          <input
            id="search-page-input"
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Tables, linen, walnut…"
            className="h-12 w-full rounded-[3px] border border-stone bg-white/60 pr-3 pl-11 text-base placeholder:text-ink-soft/80"
          />
        </div>
        <button type="submit" className={buttonPrimary}>
          Search
        </button>
      </form>

      {q ? (
        <ListingView
          result={result}
          mode="search"
          pathname="/search"
          extra={{ q }}
          empty={
            <div className="flex flex-col gap-5 py-6">
              <p className="font-display text-2xl">Nothing matches &ldquo;{q}&rdquo;.</p>
              <Suggestions />
            </div>
          }
        />
      ) : (
        <div className="mt-10">
          <Suggestions />
        </div>
      )}
    </>
  );
}

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="shell pt-8 md:pt-12">
      <Suspense
        fallback={
          <>
            <div className="h-12 w-72 bg-ink/[0.06]" />
            <div className="mt-6 h-12 max-w-xl bg-ink/[0.06]" />
            <ListingSkeleton title={false} />
          </>
        }
      >
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
