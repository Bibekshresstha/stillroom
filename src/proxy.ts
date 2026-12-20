import { NextResponse, type NextRequest } from "next/server";
import known from "@/generated/handles.json";
import { storefront } from "@/lib/shopify/client";

/**
 * Real 404s for products and rooms that don't exist.
 *
 * With Cache Components the page sends its prerendered shell (and a 200)
 * before `notFound()` can run, so a missing handle would answer "200 OK" with
 * a not-found message: a soft 404. Next.js' advice is to check the slug in
 * Proxy, before streaming starts. Handles known at build time
 * (scripts/catalog-handles.mjs) pass straight through with no network work;
 * an unknown one costs one tiny Storefront query, remembered for five minutes,
 * so pieces added after the build still open.
 */

const KNOWN = { products: new Set<string>(known.products), collections: new Set<string>(known.collections) };

const TTL_MS = 5 * 60 * 1000;
const seen = new Map<string, { exists: boolean; at: number }>();

const QUERIES = {
  products: "query Exists($handle: String!) { node: product(handle: $handle) { id } }",
  collections: "query Exists($handle: String!) { node: collection(handle: $handle) { id } }",
} as const;

async function exists(kind: keyof typeof QUERIES, handle: string): Promise<boolean> {
  if (KNOWN[kind].has(handle)) return true;
  const key = `${kind}/${handle}`;
  const hit = seen.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.exists;
  try {
    const data = await storefront<{ node: { id: string } | null }>(QUERIES[kind], { handle });
    const found = Boolean(data.node);
    // Random URLs from crawlers must not grow this without limit.
    if (seen.size > 500) seen.clear();
    seen.set(key, { exists: found, at: Date.now() });
    return found;
  } catch {
    // If the catalog can't be reached, let the page decide; never 404 a real piece.
    return true;
  }
}

export async function proxy(request: NextRequest) {
  const [, kind, handle, extra] = request.nextUrl.pathname.split("/");
  if ((kind !== "products" && kind !== "collections") || !handle || extra !== undefined) return;
  // "all" is the whole catalog, not a Shopify collection.
  if (kind === "collections" && handle === "all") return;
  if (await exists(kind, decodeURIComponent(handle))) return;
  // An unmatched path renders app/not-found.tsx with a real 404 status.
  return NextResponse.rewrite(new URL("/_missing", request.url), { status: 404 });
}

export const config = {
  matcher: ["/products/:handle", "/collections/:handle"],
};
