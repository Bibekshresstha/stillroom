import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/product/buy-box";
import { Gallery } from "@/components/product/gallery";
import { ProductGrid } from "@/components/product/product-grid";
import { RecentlyViewed, RecordView } from "@/components/product/recently-viewed";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ChevronDownIcon } from "@/components/ui/icons";
import { sanitizeMerchantHtml } from "@/lib/merchant-html";
import { roomName } from "@/lib/rooms";
import { getProduct, getProductHandles, getRecommendations } from "@/lib/shopify/catalog";
import { OG_BASE, siteUrl } from "@/lib/site";
import { productJsonLd, serializeJsonLd } from "@/lib/structured-data";

export async function generateStaticParams() {
  const products = await getProductHandles();
  return products.map((p) => ({ handle: p.handle }));
}

export async function generateMetadata({ params }: PageProps<"/products/[handle]">): Promise<Metadata> {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) return { title: "Piece not found", robots: { index: false } };
  const image = product.images[0];
  return {
    title: product.seoTitle,
    description: product.seoDescription,
    alternates: { canonical: `/products/${product.handle}` },
    openGraph: {
      ...OG_BASE,
      title: product.seoTitle,
      description: product.seoDescription,
      url: `/products/${product.handle}`,
      images: image
        ? [{ url: `${image.url}${image.url.includes("?") ? "&" : "?"}width=1200`, alt: image.alt }]
        : undefined,
    },
  };
}

const POLICIES = [
  {
    title: "Delivery",
    body: "Each piece is made to order and ships in 4 to 6 weeks. Delivery is free on orders over $500, with two people to carry it to the room you choose.",
  },
  {
    title: "Returns",
    body: "Live with it for 30 nights. If it isn't right, book a collection and we refund the full price once it's back with us.",
  },
];

function Disclosure({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="group border-b border-stone" open={open}>
      <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 text-[0.9375rem] font-medium">
        {title}
        <ChevronDownIcon size={18} className="transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="pb-6">{children}</div>
    </details>
  );
}

export default async function ProductPage({ params }: PageProps<"/products/[handle]">) {
  const { handle } = await params;
  const [product, related] = await Promise.all([getProduct(handle), getRecommendations(handle)]);
  if (!product) notFound();

  const collection = product.collections[0];
  const room = collection
    ? { name: roomName(collection.handle, collection.title), href: `/collections/${collection.handle}` }
    : null;
  const lead = product.images[0] ?? null;

  return (
    <>
      <div className="shell pt-6 md:pt-8">
        <Breadcrumbs
          items={[{ href: "/", label: "Home" }, ...(room ? [{ href: room.href, label: room.name }] : [])]}
          current={product.title}
        />

        <div className="mt-6 grid gap-10 lg:grid-cols-12 lg:gap-x-14">
          <div className="lg:col-span-7">
            <Gallery images={product.images} title={product.title} handle={product.handle} />
          </div>

          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              {product.category ? (
                <p className="text-sm smallcaps text-ink-soft">
                  {room ? (
                    <Link href={room.href} className="hover:text-ink">
                      {room.name}, {product.category.toLowerCase()}
                    </Link>
                  ) : (
                    product.category
                  )}
                </p>
              ) : null}
              <h1 className="mt-2 font-display text-headline">{product.title}</h1>

              <BuyBox
                product={{
                  handle: product.handle,
                  title: product.title,
                  options: product.options,
                  variants: product.variants,
                  image: lead,
                  variantsSharePhoto: product.variantsSharePhoto,
                }}
              />

              <div className="mt-10 border-t border-stone">
                <Disclosure title="Details" open>
                  <div
                    className="rich-text text-[0.9375rem] leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: sanitizeMerchantHtml(product.descriptionHtml) }}
                  />
                </Disclosure>
                {POLICIES.map((policy) => (
                  <Disclosure key={policy.title} title={policy.title}>
                    <p className="text-[0.9375rem] leading-relaxed text-ink-soft">{policy.body}</p>
                  </Disclosure>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {related.length ? (
        <section className="shell mt-20 md:mt-28" aria-labelledby="related-title">
          <h2 id="related-title" className="border-b border-stone pb-4 font-display text-title">
            Pairs well with
          </h2>
          <div className="mt-8">
            <ProductGrid products={related} layout="row" />
          </div>
        </section>
      ) : null}

      <RecentlyViewed excludeHandle={product.handle} />
      <RecordView item={{ handle: product.handle, title: product.title, price: product.priceMin, image: lead }} />

      {productJsonLd(product, siteUrl(), room).map((data, index) => (
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />
      ))}
    </>
  );
}
