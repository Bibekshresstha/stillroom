import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ListingView } from "@/components/listing/listing-view";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ListingSkeleton } from "@/components/ui/skeletons";
import { parseListingParams } from "@/lib/listing";
import { ALL_HANDLE } from "@/lib/rooms";
import { getCollection, getCollectionListing, getCollections } from "@/lib/shopify/catalog";
import { OG_BASE } from "@/lib/site";

export async function generateStaticParams() {
  const collections = await getCollections();
  return [{ handle: ALL_HANDLE }, ...collections.map((c) => ({ handle: c.handle }))];
}

export async function generateMetadata({ params }: PageProps<"/collections/[handle]">): Promise<Metadata> {
  const { handle } = await params;
  const collection = await getCollection(handle);
  if (!collection) return { title: "Room not found", robots: { index: false } };
  const title = collection.handle === ALL_HANDLE ? collection.name : `${collection.name} furniture`;
  return {
    title,
    description: collection.description,
    // Filtered and sorted URLs all canonicalize to the bare collection.
    alternates: { canonical: `/collections/${collection.handle}` },
    openGraph: {
      ...OG_BASE,
      title,
      description: collection.description,
      url: `/collections/${collection.handle}`,
      images: collection.image ? [{ url: `${collection.image.url}&width=1200`, alt: collection.name }] : undefined,
    },
  };
}

async function CollectionListing({
  handle,
  searchParams,
}: {
  handle: string;
  searchParams: PageProps<"/collections/[handle]">["searchParams"];
}) {
  const params = parseListingParams(await searchParams, "collection");
  const result = await getCollectionListing(handle, params);
  if (!result) notFound();
  return (
    <ListingView
      result={result}
      mode="collection"
      pathname={`/collections/${handle}`}
      empty={<p className="py-10 text-ink-soft">This room has no pieces yet.</p>}
    />
  );
}

export default async function CollectionPage({ params, searchParams }: PageProps<"/collections/[handle]">) {
  const { handle } = await params;
  const collection = await getCollection(handle);
  if (!collection) notFound();

  return (
    <div className="shell pt-6 md:pt-8">
      <Breadcrumbs items={[{ href: "/", label: "Home" }]} current={collection.name} />
      <header className="mt-6 grid gap-4 md:mt-8 md:grid-cols-12 md:items-end md:gap-x-10">
        <h1 className="font-display text-display md:col-span-7">{collection.name}</h1>
        {collection.description ? (
          <p className="max-w-[46ch] text-ink-soft md:col-span-5 md:pb-2">{collection.description}</p>
        ) : null}
      </header>
      {/* Filters and sort read the URL, so the grid streams in at request time. */}
      <Suspense fallback={<ListingSkeleton title={false} />}>
        <CollectionListing handle={collection.handle} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
