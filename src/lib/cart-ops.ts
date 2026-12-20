/**
 * Optimistic cart operations. The UI shows `applyCartOps(serverCart, pending)`
 * while Server Actions are in flight; React's useOptimistic drops the pending
 * list when the transition settles and the real cart takes over.
 */
import { multiplyMoney } from "./money";
import type { Cart, CartLine, Money, SelectedOption, ShopImage } from "./shopify/types";

export type OptimisticMerchandise = {
  id: string;
  title: string;
  price: Money;
  selectedOptions: SelectedOption[];
  image: ShopImage | null;
  product: { handle: string; title: string };
};

export type CartOp =
  | { type: "add"; merchandise: OptimisticMerchandise; quantity: number }
  | { type: "update"; lineId: string; quantity: number }
  | { type: "remove"; lineId: string };

export const MAX_LINE_QUANTITY = 99;

const EMPTY_CART: Cart = {
  id: "optimistic",
  checkoutUrl: "",
  totalQuantity: 0,
  subtotal: { amount: 0, currencyCode: "USD" },
  lines: [],
};

function clampQuantity(quantity: number): number {
  return Math.max(0, Math.min(MAX_LINE_QUANTITY, Math.floor(quantity)));
}

function withQuantity(line: CartLine, quantity: number): CartLine {
  return { ...line, quantity, total: multiplyMoney(line.unitPrice, quantity) };
}

function applyOne(cart: Cart, op: CartOp): Cart {
  let lines = cart.lines;
  switch (op.type) {
    case "add": {
      const existing = lines.find((l) => l.merchandise.id === op.merchandise.id);
      if (existing) {
        lines = lines.map((l) => (l === existing ? withQuantity(l, clampQuantity(l.quantity + op.quantity)) : l));
      } else {
        const quantity = clampQuantity(op.quantity);
        // Shopify returns newest lines first; mirror that so nothing jumps.
        lines = [
          {
            id: `optimistic:${op.merchandise.id}`,
            quantity,
            unitPrice: op.merchandise.price,
            total: multiplyMoney(op.merchandise.price, quantity),
            merchandise: {
              id: op.merchandise.id,
              title: op.merchandise.title,
              selectedOptions: op.merchandise.selectedOptions,
              image: op.merchandise.image,
              product: op.merchandise.product,
            },
          },
          ...lines,
        ];
      }
      break;
    }
    case "update": {
      const quantity = clampQuantity(op.quantity);
      lines =
        quantity === 0
          ? lines.filter((l) => l.id !== op.lineId)
          : lines.map((l) => (l.id === op.lineId ? withQuantity(l, quantity) : l));
      break;
    }
    case "remove":
      lines = lines.filter((l) => l.id !== op.lineId);
      break;
  }

  const currencyCode = lines[0]?.unitPrice.currencyCode ?? cart.subtotal.currencyCode;
  const cents = lines.reduce((sum, l) => sum + Math.round(l.total.amount * 100), 0);
  return {
    ...cart,
    lines,
    totalQuantity: lines.reduce((sum, l) => sum + l.quantity, 0),
    subtotal: { amount: cents / 100, currencyCode },
  };
}

export function applyCartOps(cart: Cart | null, ops: CartOp[]): Cart | null {
  if (!ops.length) return cart;
  return ops.reduce(applyOne, cart ?? EMPTY_CART);
}
