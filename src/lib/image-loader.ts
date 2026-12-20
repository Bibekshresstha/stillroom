/**
 * next/image loader for Shopify's CDN. cdn.shopify.com resizes with
 * `?width=` and negotiates AVIF/WebP from the Accept header, so images skip
 * the Vercel optimizer (and its quota) entirely. Quality is left to the CDN.
 *
 * No "use client" directive: it is a pure function, called by next/image in
 * the browser and by getImageProps() on the server.
 */
export default function shopifyImageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  if (!src.startsWith("https://cdn.shopify.com/")) return src;
  const url = new URL(src);
  url.searchParams.set("width", String(width));
  return url.toString();
}
