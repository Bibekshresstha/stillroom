"use server";

import { MAX_LINE_QUANTITY } from "./cart-ops";
import { addLines, createCart, fetchCart, readCartId, removeLine, updateLine, writeCartId } from "./shopify/cart";
import type { Cart, CartActionResult } from "./shopify/types";

/**
 * Cart Server Actions. They return the updated cart instead of revalidating
 * the page, so a quantity change costs one Storefront round trip and no
 * re-render of the catalog.
 */

const VARIANT_GID = /^gid:\/\/shopify\/ProductVariant\/[\w-]+$/;
// Real stores append "?cart=<token>" to line ids.
const LINE_GID = /^gid:\/\/shopify\/CartLine\/\S{1,256}$/;

const FAILED = "Your cart couldn't be updated. Check your connection and try again.";

function validQuantity(quantity: unknown, min: number): quantity is number {
  return Number.isInteger(quantity) && (quantity as number) >= min && (quantity as number) <= MAX_LINE_QUANTITY;
}

async function freshCart(cart: Cart | null): Promise<CartActionResult> {
  if (cart) return { ok: true, cart };
  return { ok: false, message: "Your cart has expired. Add the piece again to start a new one." };
}

export async function addToCart(variantId: string, quantity: number): Promise<CartActionResult> {
  if (typeof variantId !== "string" || !VARIANT_GID.test(variantId) || !validQuantity(quantity, 1)) {
    return { ok: false, message: "That piece can't be added. Reload the page and try again." };
  }
  const lines = [{ merchandiseId: variantId, quantity }];
  try {
    const cartId = await readCartId();
    if (cartId) {
      const cart = await addLines(cartId, lines).catch(() => null);
      if (cart) return { ok: true, cart };
    }
    // No cart yet, or the stored one expired: start a new one.
    const cart = await createCart(lines);
    await writeCartId(cart.id);
    return { ok: true, cart };
  } catch {
    return { ok: false, message: FAILED };
  }
}

export async function updateCartLine(lineId: string, quantity: number): Promise<CartActionResult> {
  if (typeof lineId !== "string" || !LINE_GID.test(lineId) || !validQuantity(quantity, 0)) {
    return { ok: false, message: FAILED };
  }
  try {
    const cartId = await readCartId();
    if (!cartId) return freshCart(null);
    const cart = quantity === 0 ? await removeLine(cartId, lineId) : await updateLine(cartId, lineId, quantity);
    return freshCart(cart ?? (await fetchCart(cartId)));
  } catch {
    return { ok: false, message: FAILED };
  }
}

export async function removeCartLine(lineId: string): Promise<CartActionResult> {
  return updateCartLine(lineId, 0);
}
