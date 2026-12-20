"use client";

import Link from "next/link";
import { Suspense } from "react";
import { buttonPrimary } from "@/components/ui/styles";
import { useCart, useCartActions } from "./cart-context";
import { CartLines } from "./cart-lines";
import { CartSummary } from "./cart-summary";

function CartPageBody() {
  const { cart, isUpdating } = useCart();
  const { error, dismissError } = useCartActions();

  if (!cart || cart.lines.length === 0) {
    return (
      <div className="mt-8 flex flex-col items-start gap-5 border-t border-stone pt-10">
        <p className="text-lg text-ink-soft">Your cart is empty. Pieces you add will wait here.</p>
        <Link href="/collections/all" className={buttonPrimary}>
          Browse all furniture
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 grid gap-10 border-t border-stone lg:grid-cols-12 lg:gap-x-14" data-cart-root>
      <div className="lg:col-span-8">
        <h2 className="sr-only outline-none" tabIndex={-1} data-cart-focus>
          Items
        </h2>
        {error ? (
          <div
            role="alert"
            className="mt-6 flex items-start justify-between gap-3 border-l-2 border-walnut bg-paper-deep px-4 py-3 text-sm"
          >
            <p>{error}</p>
            <button type="button" onClick={dismissError} className="shrink-0 underline underline-offset-4">
              Dismiss
            </button>
          </div>
        ) : null}
        <CartLines cart={cart} imageSize={112} />
      </div>
      <aside className="lg:col-span-4 lg:pt-6" aria-label="Order summary">
        <div className="bg-paper-deep p-6 lg:sticky lg:top-24">
          <CartSummary cart={cart} isUpdating={isUpdating} />
        </div>
      </aside>
    </div>
  );
}

export function CartPageView() {
  // Reserved height: the cart streams in after the static shell, and the
  // footer must not jump when the empty state (or the first lines) arrive.
  return (
    <div className="min-h-[22rem]">
      <Suspense fallback={<p className="mt-8 border-t border-stone pt-10 text-ink-soft">Loading your cart…</p>}>
        <CartPageBody />
      </Suspense>
    </div>
  );
}
