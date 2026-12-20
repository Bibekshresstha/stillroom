import { NextResponse, type NextRequest } from "next/server";
import { normalizeQuery, predictiveSearch } from "@/lib/shopify/catalog";

/**
 * GET /api/predictive-search?q=wal
 * A GET route (not a Server Action) so responses are cacheable by the browser
 * and CDN, and a typing user's stale requests can be aborted.
 */
export async function GET(request: NextRequest) {
  const q = normalizeQuery(request.nextUrl.searchParams.get("q") ?? "").toLowerCase();
  try {
    const result = await predictiveSearch(q);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, max-age=60, s-maxage=600, stale-while-revalidate=86400" },
    });
  } catch {
    return NextResponse.json({ products: [], collections: [] }, { status: 502 });
  }
}
