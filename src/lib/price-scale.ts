/**
 * Maps a price slider's position (0..STEPS) to a price and back.
 *
 * Furniture prices spread from tens to tens of thousands of dollars, so a
 * linear slider would crush every chair and vase into its first few pixels.
 * Wide ranges use a logarithmic scale; prices in between snap to "nice"
 * amounts ($230, $1,250, $4,500), and the two ends are always exactly the
 * catalog's lowest and highest price, so dragging to an end means "no limit".
 */

export const STEPS = 1000;

/** Spreads wider than this ratio use the log scale. */
const LOG_RATIO = 8;

export type PriceScale = {
  min: number;
  max: number;
  toPrice: (position: number) => number;
  toPosition: (price: number) => number;
};

/** Rounds to a step that suits the amount's size: $5 under $100 up to $250 over $10,000. */
export function nicePrice(amount: number): number {
  const step = amount < 100 ? 5 : amount < 1000 ? 10 : amount < 5000 ? 50 : amount < 10000 ? 100 : 250;
  return Math.round(amount / step) * step;
}

export function priceScale(min: number, max: number): PriceScale {
  const lo = Math.max(0, Math.floor(min));
  const hi = Math.max(lo + 1, Math.ceil(max));
  const log = lo > 0 && hi / lo >= LOG_RATIO;
  const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

  const raw = (t: number) => (log ? lo * (hi / lo) ** t : lo + (hi - lo) * t);
  const inverse = (price: number) => (log ? Math.log(price / lo) / Math.log(hi / lo) : (price - lo) / (hi - lo));

  return {
    min: lo,
    max: hi,
    toPrice(position) {
      if (position <= 0) return lo;
      if (position >= STEPS) return hi;
      // Strictly inside the ends, so a nice-rounded value never claims "no limit".
      return clamp(nicePrice(raw(position / STEPS)), lo + 1, hi - 1);
    },
    toPosition(price) {
      if (price <= lo) return 0;
      if (price >= hi) return STEPS;
      return clamp(Math.round(inverse(price) * STEPS), 1, STEPS - 1);
    },
  };
}

/** How many prices fall in each of `buckets` equal slices of the slider. */
export function priceHistogram(prices: number[], scale: PriceScale, buckets = 28): number[] {
  const counts = new Array<number>(buckets).fill(0);
  for (const price of prices) {
    const slot = Math.min(buckets - 1, Math.floor((scale.toPosition(price) / STEPS) * buckets));
    counts[slot] += 1;
  }
  return counts;
}
