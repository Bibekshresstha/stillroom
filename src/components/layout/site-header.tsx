import Link from "next/link";
import { Suspense } from "react";
import { CartButton, CartButtonFallback } from "@/components/cart/cart-button";
import { SearchDialog } from "@/components/search/search-dialog";
import { getCollections } from "@/lib/shopify/catalog";
import { NavLinks } from "./nav-links";

export async function SiteHeader() {
  const rooms = await getCollections();
  const links = [
    ...rooms.map((room) => ({ href: `/collections/${room.handle}`, label: room.name })),
    { href: "/collections/all", label: "Shop all" },
  ];

  return (
    <header className="border-b border-stone bg-paper/95 backdrop-blur-sm md:sticky md:top-0 md:z-30">
      <div className="shell flex h-16 items-center gap-6">
        <Link
          href="/"
          className="-ml-1 px-1 font-display text-[1.75rem] leading-none tracking-[-0.02em]"
          aria-label="Stillroom, home"
        >
          Stillroom
        </Link>
        <nav aria-label="Rooms" className="hidden flex-1 md:block">
          <NavLinks links={links} className="flex items-center gap-1" />
        </nav>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <SearchDialog />
          <Suspense fallback={<CartButtonFallback />}>
            <CartButton />
          </Suspense>
        </div>
      </div>
      {/* Phones: rooms as a scrollable row instead of a hidden menu. */}
      <nav aria-label="Rooms" className="border-t border-stone md:hidden">
        <NavLinks
          links={links}
          compact
          className="shell no-scrollbar flex items-center gap-1 overflow-x-auto py-1 [&>li:first-child]:-ml-1.5"
        />
      </nav>
    </header>
  );
}
