import type { Metadata } from "next";
import Link from "next/link";
import { buttonPrimary, textLink } from "@/components/ui/styles";
import { getCollections } from "@/lib/shopify/catalog";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default async function NotFound() {
  const rooms = await getCollections();
  return (
    <div className="shell py-16 md:py-24">
      <p className="text-sm smallcaps text-ink-soft">Page not found</p>
      <h1 className="mt-3 max-w-[18ch] font-display text-headline">This page has moved, or it never existed.</h1>
      <p className="mt-5 max-w-[48ch] text-ink-soft">
        The piece may have been retired from the catalog. Start from a room, or search for what you had in mind.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
        <Link href="/collections/all" className={buttonPrimary}>
          Browse all furniture
        </Link>
        <Link href="/search" className={textLink}>
          Search the catalog
        </Link>
      </div>
      <ul className="mt-12 flex flex-wrap gap-2">
        {rooms.map((room) => (
          <li key={room.handle}>
            <Link
              href={`/collections/${room.handle}`}
              className="inline-flex h-10 items-center rounded-full border border-stone px-4 hover:border-ink"
            >
              {room.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
