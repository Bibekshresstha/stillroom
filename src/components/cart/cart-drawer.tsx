"use client";

import Link from "next/link";
import { Suspense } from "react";
import { CloseIcon } from "@/components/ui/icons";
import { buttonPrimary, iconButton, textLink } from "@/components/ui/styles";
import { formatMoney } from "@/lib/money";
import { useCart, useCartActions } from "./cart-context";
import { CartLines } from "./cart-lines";
import { CartSummary } from "./cart-summary";

function CartError() {
  const { error, dismissError } = useCartActions();
  if (!error) return null;
  return (
    <div
      role="alert"
      className="mx-6 mt-4 flex items-start justify-between gap-3 border-l-2 border-walnut bg-paper-deep px-4 py-3 text-sm"
    >
      <p>{error}</p>
      <button type="button" onClick={dismissError} className="shrink-0 underline underline-offset-4">
        Dismiss
      </button>
    </div>
  );
}

function DrawerBody() {
  const { cart, isUpdating } = useCart();
  const { close } = useCartActions();
  const count = cart?.totalQuantity ?? 0;

  return (
    <>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {isUpdating
          ? "Updating your cart"
          : cart && count > 0
            ? `${count} ${count === 1 ? "item" : "items"} in your cart. Subtotal ${formatMoney(cart.subtotal)}.`
            : ""}
      </p>
      {!cart || cart.lines.length === 0 ? (
        <div className="flex flex-1 flex-col items-start gap-5 px-6 py-10">
          <p className="font-display text-2xl">Your cart is empty.</p>
          <p className="text-ink-soft">Pieces you add will wait here while you keep browsing.</p>
          <Link href="/collections/all" onClick={close} className={buttonPrimary}>
            Browse all furniture
          </Link>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto overscroll-contain px-6">
            <CartLines cart={cart} onNavigate={close} />
          </div>
          <div className="border-t border-stone px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <CartSummary cart={cart} isUpdating={isUpdating} />
            <p className="mt-4 text-center text-sm">
              <Link href="/cart" onClick={close} className={textLink}>
                View full cart
              </Link>
            </p>
          </div>
        </>
      )}
    </>
  );
}

export function CartDrawer() {
  const { registerDrawer, close, justOpened } = useCartActions();

  return (
    <dialog
      data-lenis-prevent
      ref={registerDrawer}
      className="sheet"
      aria-labelledby="cart-drawer-title"
      onClose={close}
      onClick={(event) => {
        // A click on the backdrop targets the dialog element itself. The second
        // tap of a double tap on "Add to cart" lands here as the drawer opens.
        if (event.target === event.currentTarget && !justOpened()) close();
      }}
      data-testid="cart-drawer"
    >
      <div className="flex h-full flex-col" data-cart-root>
        <div className="flex items-center justify-between border-b border-stone py-3 pr-3 pl-6">
          <h2 id="cart-drawer-title" className="font-display text-2xl outline-none" tabIndex={-1} data-cart-focus>
            Your cart
          </h2>
          <button type="button" onClick={close} className={iconButton} aria-label="Close cart" autoFocus>
            <CloseIcon />
          </button>
        </div>
        <CartError />
        <Suspense fallback={<p className="px-6 py-10 text-ink-soft">Loading your cart…</p>}>
          <DrawerBody />
        </Suspense>
      </div>
    </dialog>
  );
}
