import { describe, expect, it } from "vitest";
import { applyCartOps, type OptimisticMerchandise } from "./cart-ops";
import type { Cart } from "./shopify/types";

const usd = (amount: number) => ({ amount, currencyCode: "USD" });

const cart: Cart = {
  id: "gid://shopify/Cart/1",
  checkoutUrl: "https://example.com/checkout",
  totalQuantity: 2,
  subtotal: usd(458),
  lines: [
    {
      id: "gid://shopify/CartLine/1",
      quantity: 2,
      unitPrice: usd(229),
      total: usd(458),
      merchandise: {
        id: "gid://shopify/ProductVariant/chair-walnut",
        title: "Walnut",
        selectedOptions: [{ name: "Wood Finish", value: "Walnut" }],
        image: null,
        product: { handle: "oak-timber-dining-chair", title: "Oak Timber Dining Chair" },
      },
    },
  ],
};

const table: OptimisticMerchandise = {
  id: "gid://shopify/ProductVariant/table-oak",
  title: "White Oak",
  price: usd(3200),
  selectedOptions: [{ name: "Wood Finish", value: "White Oak" }],
  image: null,
  product: { handle: "architectural-oak-dining-table", title: "Architectural Oak Dining Table" },
};

describe("applyCartOps", () => {
  it("returns the cart untouched with no pending ops", () => {
    expect(applyCartOps(cart, [])).toBe(cart);
    expect(applyCartOps(null, [])).toBeNull();
  });

  it("adds a new line first, like Shopify does, and recomputes totals", () => {
    const next = applyCartOps(cart, [{ type: "add", merchandise: table, quantity: 1 }])!;
    expect(next.lines.map((l) => l.merchandise.id)).toEqual([table.id, cart.lines[0]!.merchandise.id]);
    expect(next.lines[0]!.id).toBe(`optimistic:${table.id}`);
    expect(next.totalQuantity).toBe(3);
    expect(next.subtotal).toEqual(usd(3658));
  });

  it("merges an add into an existing line", () => {
    const merch = { ...table, id: cart.lines[0]!.merchandise.id, price: usd(229) };
    const next = applyCartOps(cart, [{ type: "add", merchandise: merch, quantity: 3 }])!;
    expect(next.lines).toHaveLength(1);
    expect(next.lines[0]!.quantity).toBe(5);
    expect(next.subtotal.amount).toBe(1145);
  });

  it("creates a cart from nothing", () => {
    const next = applyCartOps(null, [{ type: "add", merchandise: table, quantity: 2 }])!;
    expect(next.totalQuantity).toBe(2);
    expect(next.subtotal).toEqual(usd(6400));
    expect(next.checkoutUrl).toBe("");
  });

  it("updates, removes and treats quantity 0 as remove", () => {
    const id = cart.lines[0]!.id;
    expect(applyCartOps(cart, [{ type: "update", lineId: id, quantity: 4 }])!.subtotal.amount).toBe(916);
    expect(applyCartOps(cart, [{ type: "update", lineId: id, quantity: 0 }])!.lines).toHaveLength(0);
    expect(applyCartOps(cart, [{ type: "remove", lineId: id }])!.totalQuantity).toBe(0);
  });

  it("applies queued ops in order and clamps quantities", () => {
    const id = cart.lines[0]!.id;
    const next = applyCartOps(cart, [
      { type: "update", lineId: id, quantity: 3 },
      { type: "update", lineId: id, quantity: 500 },
    ])!;
    expect(next.lines[0]!.quantity).toBe(99);
  });

  it("keeps cents exact", () => {
    const merch = { ...table, id: "v", price: usd(249.99) };
    expect(applyCartOps(null, [{ type: "add", merchandise: merch, quantity: 3 }])!.subtotal.amount).toBe(749.97);
  });
});
