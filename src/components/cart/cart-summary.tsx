"use client";

import { buttonAccent } from "@/components/ui/styles";
import { formatMoney } from "@/lib/money";
import type { Cart } from "@/lib/shopify/types";

export function CartSummary({ cart, isUpdating }: { cart: Cart; isUpdating: boolean }) {
  // An optimistic cart has no checkout URL until Shopify answers.
  const ready = Boolean(cart.checkoutUrl) && !isUpdating;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-[0.9375rem]">Subtotal</span>
        <span className="font-display text-2xl tabular" data-testid="cart-subtotal">
          {formatMoney(cart.subtotal)}
        </span>
      </div>
      <p className="text-sm text-ink-soft">Delivery and taxes are calculated at checkout.</p>
      {ready ? (
        <a href={cart.checkoutUrl} className={`${buttonAccent} w-full`} data-testid="checkout-link">
          Check out
        </a>
      ) : (
        <button type="button" className={`${buttonAccent} w-full`} disabled aria-disabled="true">
          Updating cart…
        </button>
      )}
      <p className="text-xs leading-relaxed text-ink-soft">
        Checkout is simulated. It opens mock.shop&rsquo;s placeholder checkout, and no payment is taken.
      </p>
    </div>
  );
}
