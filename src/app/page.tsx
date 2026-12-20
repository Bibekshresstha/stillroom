import type { Metadata } from "next";
import Link from "next/link";
import { Hero } from "@/components/home/hero";
import { MaterialStudy } from "@/components/home/material-study";
import { Promises } from "@/components/home/promises";
import { RoomTiles, type RoomTile } from "@/components/home/room-tiles";
import { ProductGrid } from "@/components/product/product-grid";
import { textLink } from "@/components/ui/styles";
import { getCollectionProducts, getCollections, getFeaturedProducts, getProduct } from "@/lib/shopify/catalog";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/site";

const HERO_HANDLE = "walnut-dining-table-with-sculpted-base";

// Canonical lives here, not in the root layout, so other pages never inherit "/".
export const metadata: Metadata = { alternates: { canonical: "/" } };

async function getRoomTiles(): Promise<RoomTile[]> {
  const rooms = (await getCollections()).slice(0, 4);
  return Promise.all(
    rooms.map(async (room) => {
      const products = (await getCollectionProducts(room.handle, "featured")) ?? [];
      const lead = products[0];
      return {
        handle: room.handle,
        name: room.name,
        count: products.length,
        image: lead?.images[2] ?? lead?.images[0] ?? room.image,
      };
    }),
  );
}

export default async function HomePage() {
  const [rooms, featured, heroProduct] = await Promise.all([
    getRoomTiles(),
    getFeaturedProducts(),
    getProduct(HERO_HANDLE),
  ]);
  const hero = heroProduct ?? featured[0] ?? null;
  const dining = rooms[0];

  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: siteUrl(),
    description: SITE_DESCRIPTION,
  };

  return (
    <>
      <Hero
        product={hero}
        secondaryHref={dining ? `/collections/${dining.handle}` : "/search"}
        secondaryLabel={dining ? `Explore ${dining.name.toLowerCase()}` : "Search the catalog"}
      />

      <RoomTiles rooms={rooms} />

      <section className="shell mt-24 md:mt-36" aria-labelledby="featured-title">
        <div className="mb-8 flex items-end justify-between gap-6 border-b border-stone pb-5 md:mb-10">
          <h2 id="featured-title" className="font-display text-headline">
            Featured pieces
          </h2>
          <Link href="/collections/all" className={`${textLink} shrink-0 pb-1 text-[0.9375rem]`}>
            Shop all furniture
          </Link>
        </div>
        <ProductGrid products={featured} layout="row" />
      </section>

      {dining ? <MaterialStudy diningHandle={dining.handle} /> : null}

      <Promises />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
