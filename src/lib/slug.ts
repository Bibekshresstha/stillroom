/** "Ebonized Ash" -> "ebonized-ash", "Beds & accessories" -> "beds-accessories". */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** "dining chairs" -> "Dining chairs" */
export function sentenceCase(value: string): string {
  const trimmed = value.trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

// Short joining words stay lowercase inside a title, as in "Desk with Metal Accents".
const MINOR_WORDS = new Set([
  "a",
  "an",
  "and",
  "as",
  "at",
  "but",
  "by",
  "for",
  "from",
  "in",
  "into",
  "nor",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);

/**
 * "Walnut dining table with sculpted base" -> "Walnut Dining Table with Sculpted Base".
 * Catalog titles mix sentence case and Title Case; product names read as one
 * family when they share a style. Letters already capitalised (acronyms) stay.
 */
export function titleCase(value: string): string {
  const words = value.trim().split(/\s+/);
  return words
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && index < words.length - 1 && MINOR_WORDS.has(lower)) return lower;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}
