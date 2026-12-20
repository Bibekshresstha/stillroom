import "server-only";
import sanitizeHtml from "sanitize-html";

/**
 * Product descriptions are merchant-authored HTML from the Storefront API.
 * Keep text formatting only; drop scripts, styles, iframes, images and every
 * attribute except safe link targets. Runs on the server, so the sanitizer
 * never ships to the browser.
 */
export function sanitizeMerchantHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ["p", "br", "ul", "ol", "li", "strong", "b", "em", "i", "h3", "h4", "h5", "a", "blockquote"],
    allowedAttributes: { a: ["href", "rel"] },
    allowedSchemes: ["https", "mailto"],
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
    transformTags: {
      h1: "h3",
      h2: "h3",
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener nofollow" }, true),
    },
  });
}
