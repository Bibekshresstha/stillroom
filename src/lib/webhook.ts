import { createHmac, timingSafeEqual } from "node:crypto";

/** Shopify signs webhook bodies: base64(HMAC-SHA256(secret, rawBody)). */
export function verifyShopifyHmac(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest();
  let received: Buffer;
  try {
    received = Buffer.from(signature, "base64");
  } catch {
    return false;
  }
  return received.length === expected.length && timingSafeEqual(received, expected);
}

/** Cache tags to revalidate for a webhook topic and payload. */
export function tagsForTopic(topic: string | null, payload: { handle?: unknown }): string[] {
  const handle = typeof payload.handle === "string" ? payload.handle : null;
  if (topic?.startsWith("products/")) {
    return ["products", ...(handle ? [`product:${handle}`] : [])];
  }
  if (topic?.startsWith("collections/")) {
    return ["collections", "products", ...(handle ? [`collection:${handle}`] : [])];
  }
  return [];
}
