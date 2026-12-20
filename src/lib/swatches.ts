import { slugify } from "./slug";

/**
 * Tones for option values that are materials. Values not listed here render
 * as text chips. Keyed by slug so "Ebonized Ash" and "ebonized-ash" match.
 */
const SWATCHES: Record<string, string> = {
  "white-oak": "#D8C3A0",
  walnut: "#6B4430",
  "ebonized-ash": "#2C2824",
  "natural-oak": "#C9A774",
  "matte-black": "#232120",
  "brushed-brass": "#B8964F",
  boucle: "#E9E3D6",
  linen: "#D6CCB8",
  velvet: "#6F5B4C",
};

export function swatchColor(value: string): string | undefined {
  return SWATCHES[slugify(value)];
}

/** Woods get the finish-chip treatment in the materials band and picker. */
export const WOOD_FINISHES = [
  {
    name: "White Oak",
    slug: "white-oak",
    note: "Pale, open grain that brightens a room.",
  },
  {
    name: "Walnut",
    slug: "walnut",
    note: "Deep brown that warms as it ages.",
  },
  {
    name: "Ebonized Ash",
    slug: "ebonized-ash",
    note: "Near black, with the grain still showing.",
  },
] as const;
