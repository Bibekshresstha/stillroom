import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { tagsForTopic, verifyShopifyHmac } from "@/lib/webhook";

/**
 * POST /api/revalidate: target for Shopify webhooks (products/update,
 * products/delete, collections/update). Marks the matching cache tags stale;
 * the next visit serves the old page while the fresh one renders.
 *
 * Disabled unless SHOPIFY_WEBHOOK_SECRET is set (mock.shop sends no webhooks).
 */
export async function POST(request: NextRequest) {
  const secret = process.env.SHOPIFY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhooks are not configured" }, { status: 404 });

  const body = await request.text();
  if (!verifyShopifyHmac(body, request.headers.get("x-shopify-hmac-sha256"), secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: { handle?: unknown } = {};
  try {
    payload = JSON.parse(body) as { handle?: unknown };
  } catch {
    return NextResponse.json({ error: "Body must be JSON" }, { status: 400 });
  }

  const tags = tagsForTopic(request.headers.get("x-shopify-topic"), payload);
  for (const tag of tags) revalidateTag(tag, "max");
  return NextResponse.json({ revalidated: tags });
}
