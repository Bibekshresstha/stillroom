import { describe, expect, it } from "vitest";
import { formatMoney, formatPriceRange, multiplyMoney, parseMoney } from "./money";

const usd = (amount: number) => ({ amount, currencyCode: "USD" });

describe("formatMoney", () => {
  it("drops .00 on whole amounts", () => {
    expect(formatMoney(usd(17800))).toBe("$17,800");
    expect(formatMoney(usd(229))).toBe("$229");
  });

  it("keeps cents when there are any", () => {
    expect(formatMoney(usd(249.99))).toBe("$249.99");
    expect(formatMoney(usd(1899.9))).toBe("$1,899.90");
  });

  it("formats other currencies and locales", () => {
    expect(formatMoney({ amount: 1200, currencyCode: "EUR" }, "de-DE")).toBe("1.200\u00a0€");
    expect(formatMoney({ amount: 45.5, currencyCode: "GBP" }, "en-GB")).toBe("£45.50");
  });
});

describe("formatPriceRange", () => {
  it("shows a single price when variants match", () => {
    expect(formatPriceRange(usd(480), usd(480))).toBe("$480");
  });
  it("shows 'From' when variants differ", () => {
    expect(formatPriceRange(usd(395), usd(495))).toBe("From $395");
  });
});

describe("multiplyMoney / parseMoney", () => {
  it("multiplies without floating point drift", () => {
    expect(multiplyMoney(usd(249.99), 3).amount).toBe(749.97);
    expect(multiplyMoney(usd(0.1), 3).amount).toBe(0.3);
  });
  it("parses Storefront MoneyV2 strings", () => {
    expect(parseMoney({ amount: "17800.0", currencyCode: "USD" })).toEqual(usd(17800));
  });
});
