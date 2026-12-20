import { describe, expect, it } from "vitest";
import { nicePrice, priceHistogram, priceScale, STEPS } from "./price-scale";

describe("priceScale", () => {
  const scale = priceScale(36, 17800);

  it("maps the ends exactly to the catalog's lowest and highest price", () => {
    expect(scale.toPrice(0)).toBe(36);
    expect(scale.toPrice(STEPS)).toBe(17800);
    expect(scale.toPosition(36)).toBe(0);
    expect(scale.toPosition(17800)).toBe(STEPS);
  });

  it("never lets an inner position read as an end (which would mean no limit)", () => {
    expect(scale.toPrice(1)).toBeGreaterThan(36);
    expect(scale.toPrice(STEPS - 1)).toBeLessThan(17800);
  });

  it("uses a log scale for wide spreads, so mid-priced pieces get room", () => {
    // Halfway along a $36–$17,800 slider is about $800, not about $8,900.
    const mid = scale.toPrice(STEPS / 2);
    expect(mid).toBeGreaterThan(600);
    expect(mid).toBeLessThan(1000);
  });

  it("only goes up as the thumb moves right", () => {
    let previous = 0;
    for (let p = 0; p <= STEPS; p += 7) {
      const price = scale.toPrice(p);
      expect(price).toBeGreaterThanOrEqual(previous);
      previous = price;
    }
  });

  it("round-trips a price to within one nice step", () => {
    for (const price of [79, 229, 480, 1200, 3200, 9800]) {
      const back = scale.toPrice(scale.toPosition(price));
      expect(Math.abs(back - price) / price).toBeLessThan(0.06);
    }
  });

  it("falls back to a linear scale for narrow spreads", () => {
    const narrow = priceScale(200, 600);
    expect(narrow.toPrice(STEPS / 2)).toBe(400);
  });
});

describe("nicePrice", () => {
  it("rounds to steps that suit the amount", () => {
    expect(nicePrice(37)).toBe(35);
    expect(nicePrice(233)).toBe(230);
    expect(nicePrice(1237)).toBe(1250);
    expect(nicePrice(7340)).toBe(7300);
    expect(nicePrice(14_120)).toBe(14_000);
  });
});

describe("priceHistogram", () => {
  it("counts every price once, in the slice under its position", () => {
    const scale = priceScale(36, 17800);
    const counts = priceHistogram([36, 40, 229, 17800], scale, 10);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(4);
    expect(counts[0]).toBe(2);
    expect(counts[9]).toBe(1);
  });
});
