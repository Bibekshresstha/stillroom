"use client";

import { BagIcon } from "@/components/ui/icons";
import { useCart, useCartActions } from "./cart-context";

function CartButtonView({ count, adds = 0, onClick }: { count: number | null; adds?: number; onClick?: () => void }) {
  const label = count === null ? "Cart" : `Cart, ${count} ${count === 1 ? "item" : "items"}`;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-haspopup="dialog"
      className="relative inline-flex h-11 items-center gap-2 rounded-full px-3 text-[0.9375rem] text-ink transition-colors duration-200 hover:bg-ink/[0.06]"
      data-cart-icon
    >
      <BagIcon />
      <span className="hidden sm:inline">Cart</span>
      {/* A real space, so the visible text reads "Cart 2" and stays inside the
          spoken name "Cart, 2 items". No badge while the cart is empty, so the
          bag sits flush right on phones. Keyed on the add counter so each add
          replays the pulse and the number roll. */}{" "}
      {count ? (
        <span
          key={`badge-${adds}`}
          className={`inline-flex h-5 min-w-5 items-center justify-center overflow-hidden rounded-full bg-ink px-1 text-xs leading-none text-paper tabular ${adds ? "cart-pulse" : ""}`}
          aria-hidden="true"
        >
          <span className={adds ? "cart-tick inline-block" : "inline-block"}>{count}</span>
        </span>
      ) : null}
    </button>
  );
}

/** Before the cart resolves: same footprint, opens the drawer anyway. */
export function CartButtonFallback() {
  const { open } = useCartActions();
  return <CartButtonView count={null} onClick={open} />;
}

export function CartButton() {
  const { cart } = useCart();
  const { open, adds } = useCartActions();
  return <CartButtonView count={cart?.totalQuantity ?? 0} adds={adds} onClick={open} />;
}
