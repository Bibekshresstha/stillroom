"use client";

import {
  createContext,
  startTransition,
  use,
  useCallback,
  useMemo,
  useOptimistic,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { addToCart, removeCartLine, updateCartLine } from "@/lib/cart-actions";
import { applyCartOps, type CartOp, type OptimisticMerchandise } from "@/lib/cart-ops";
import type { Cart, CartActionResult } from "@/lib/shopify/types";

/**
 * Cart state in three layers:
 *   1. `cartPromise`: the cart read on the server for this request (streams in).
 *   2. `latest`: the cart returned by the most recent Server Action.
 *   3. `pending`: optimistic operations still in flight (useOptimistic).
 * The UI shows applyCartOps(latest ?? server, pending).
 */

type CartContextValue = {
  cartPromise: Promise<Cart | null>;
  latest: Cart | null | undefined;
  pending: CartOp[];
  error: string | null;
  isOpen: boolean;
  /** Increments on every add; the header badge keys its tick animation on it. */
  adds: number;
  open: () => void;
  close: () => void;
  add: (merchandise: OptimisticMerchandise, quantity: number) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  remove: (lineId: string) => void;
  dismissError: () => void;
  registerDrawer: (el: HTMLDialogElement | null) => void;
  /** True for a moment after opening, so the second tap of a double tap can't dismiss it. */
  justOpened: () => boolean;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ cartPromise, children }: { cartPromise: Promise<Cart | null>; children: ReactNode }) {
  const [latest, setLatest] = useState<Cart | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [adds, setAdds] = useState(0);
  const [pending, addPending] = useOptimistic<CartOp[], CartOp>([], (ops, op) => [...ops, op]);
  const drawer = useRef<HTMLDialogElement | null>(null);
  const openedAt = useRef(0);

  const run = useCallback(
    (op: CartOp, action: () => Promise<CartActionResult>) => {
      setError(null);
      startTransition(async () => {
        addPending(op);
        let result: CartActionResult;
        try {
          result = await action();
        } catch {
          result = { ok: false, message: "Your cart couldn't be updated. Check your connection and try again." };
        }
        // Commit with the end of the action so the optimistic op and the
        // real cart swap in the same render (no double-counted quantity).
        startTransition(() => {
          if (result.ok) setLatest(result.cart);
          else setError(result.message);
        });
      });
    },
    [addPending],
  );

  const open = useCallback(() => {
    const el = drawer.current;
    if (el && !el.open) {
      el.showModal();
      openedAt.current = performance.now();
    }
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    drawer.current?.close();
    setIsOpen(false);
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      cartPromise,
      latest,
      pending,
      error,
      isOpen,
      adds,
      open,
      close,
      add: (merchandise, quantity) => {
        setAdds((n) => n + 1);
        run({ type: "add", merchandise, quantity }, () => addToCart(merchandise.id, quantity));
      },
      setQuantity: (lineId, quantity) =>
        run({ type: "update", lineId, quantity }, () => updateCartLine(lineId, quantity)),
      remove: (lineId) => run({ type: "remove", lineId }, () => removeCartLine(lineId)),
      dismissError: () => setError(null),
      registerDrawer: (el) => {
        drawer.current = el;
      },
      justOpened: () => performance.now() - openedAt.current < 500,
    }),
    [cartPromise, latest, pending, error, isOpen, adds, open, close, run],
  );

  return <CartContext value={value}>{children}</CartContext>;
}

function useCartContext(): CartContextValue {
  const ctx = use(CartContext);
  if (!ctx) throw new Error("Cart hooks must be used inside <CartProvider>");
  return ctx;
}

/** Actions only; never suspends. */
export function useCartActions() {
  const { add, setQuantity, remove, open, close, isOpen, adds, error, dismissError, registerDrawer, justOpened } =
    useCartContext();
  return { add, setQuantity, remove, open, close, isOpen, adds, error, dismissError, registerDrawer, justOpened };
}

/** The cart as the visitor should see it. Suspends until the server cart resolves. */
export function useCart(): { cart: Cart | null; isUpdating: boolean } {
  const { cartPromise, latest, pending } = useCartContext();
  const server = use(cartPromise);
  const base = latest !== undefined ? latest : server;
  return { cart: applyCartOps(base, pending), isUpdating: pending.length > 0 };
}
