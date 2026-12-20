import Link from "next/link";
import { getCollections } from "@/lib/shopify/catalog";
import { AUTHOR_NAME, AUTHOR_URL, REPO_URL } from "@/lib/site";

const linkClass = "text-ink-soft transition-colors duration-200 hover:text-ink";

export async function SiteFooter() {
  const rooms = await getCollections();
  return (
    <footer className="mt-24 border-t border-stone bg-paper-deep md:mt-32">
      <div className="shell grid gap-12 py-14 md:grid-cols-12 md:py-16">
        <div className="md:col-span-5">
          <p className="font-display text-3xl tracking-[-0.02em]">Stillroom</p>
          <p className="mt-3 max-w-sm text-ink-soft">
            Furniture for long dinners and slow mornings, made to order in solid wood and natural fibers.
          </p>
        </div>

        <nav aria-label="Shop" className="md:col-span-3">
          <h2 className="text-sm smallcaps text-ink">Shop</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {rooms.map((room) => (
              <li key={room.handle}>
                <Link href={`/collections/${room.handle}`} className={linkClass}>
                  {room.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/collections/all" className={linkClass}>
                All furniture
              </Link>
            </li>
          </ul>
        </nav>

        <div className="md:col-span-4">
          <h2 className="text-sm smallcaps text-ink">About this demo</h2>
          <ul className="mt-3 flex flex-col gap-2">
            <li>
              <a href={REPO_URL} className={linkClass} rel="noopener">
                Source code and case study
              </a>
            </li>
            <li>
              <a href={AUTHOR_URL} className={linkClass} rel="noopener">
                {AUTHOR_NAME}, front-end developer
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-stone">
        <div className="shell flex flex-col gap-2 py-6 text-sm text-ink-soft md:flex-row md:items-center md:justify-between">
          <p>
            Stillroom is a portfolio demo by{" "}
            <a
              href={AUTHOR_URL}
              className="text-ink underline decoration-stone underline-offset-4 hover:decoration-walnut"
              rel="noopener"
            >
              {AUTHOR_NAME}
            </a>
            .{" "}
            <a
              href={REPO_URL}
              className="text-ink underline decoration-stone underline-offset-4 hover:decoration-walnut"
              rel="noopener"
            >
              View the repository
            </a>
            .
          </p>
          <p>
            Demo store: products come from Shopify&rsquo;s mock.shop, and delivery, trial and warranty terms are
            illustrative.
          </p>
        </div>
      </div>
    </footer>
  );
}
