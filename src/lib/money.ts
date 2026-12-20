import type { Money } from "./shopify/types";

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(currencyCode: string, cents: boolean, locale: string) {
  const key = `${locale}|${currencyCode}|${cents}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: cents ? 2 : 0,
      maximumFractionDigits: cents ? 2 : 0,
    });
    formatters.set(key, f);
  }
  return f;
}

/**
 * "$17,800" for whole amounts, "$249.99" otherwise. Premium furniture prices
 * read better without ".00", but cents are never rounded away.
 */
export function formatMoney(money: Money, locale = "en-US"): string {
  const cents = Math.round(money.amount * 100) % 100 !== 0;
  return formatter(money.currencyCode, cents, locale).format(money.amount);
}

/** "$1,295" or "From $1,295" when variants differ in price. */
export function formatPriceRange(min: Money, max: Money, locale = "en-US"): string {
  if (max.amount > min.amount) return `From ${formatMoney(min, locale)}`;
  return formatMoney(min, locale);
}

export function multiplyMoney(money: Money, quantity: number): Money {
  return {
    amount: Math.round(money.amount * 100 * quantity) / 100,
    currencyCode: money.currencyCode,
  };
}

export function parseMoney(raw: { amount: string; currencyCode: string }): Money {
  return { amount: Number.parseFloat(raw.amount), currencyCode: raw.currencyCode };
}
