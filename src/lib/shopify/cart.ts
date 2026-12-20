import "server-only";
import { cookies, headers } from "next/headers";
import { StorefrontError, storefront } from "./client";
import { toCart, type RawCart } from "./normalize";
import {
  CART_CREATE_MUTATION,
  CART_LINES_ADD_MUTATION,
  CART_LINES_REMOVE_MUTATION,
  CART_LINES_UPDATE_MUTATION,
  CART_QUERY,
} from "./queries";
import type { Cart } from "./types";

/**
 * Cart reads and writes. Never cached: a cart belongs to one visitor. The
 * cart id lives in an httpOnly cookie so client JS never sees it.
 */

export const CART_COOKIE = "stillroom_cart";
const CART_MAX_AGE = 60 * 60 * 24 * 14; // Shopify carts expire after ~10 days of inactivity.

type LineInput = { merchandiseId: string; quantity: number };
type UserError = { field: string[] | null; message: string };
type MutationPayload = { cart: RawCart | null; userErrors: UserError[] };

export async function readCartId(): Promise<string | undefined> {
  return (await cookies()).get(CART_COOKIE)?.value;
}

/**
 * Secure on HTTPS only. Safari drops Secure cookies on http://localhost,
 * which would silently empty the cart when testing a production build.
 */
async function isHttps(): Promise<boolean> {
  const h = await headers();
  const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (proto) return proto === "https";
  return !/^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(h.get("host") ?? "");
}

export async function writeCartId(id: string): Promise<void> {
  (await cookies()).set(CART_COOKIE, id, {
    httpOnly: true,
    secure: await isHttps(),
    sameSite: "lax",
    path: "/",
    maxAge: CART_MAX_AGE,
  });
}

/** The visitor's cart, or null when there is none (or it expired). */
export async function getCart(): Promise<Cart | null> {
  const id = await readCartId();
  if (!id) return null;
  try {
    return await fetchCart(id);
  } catch {
    return null;
  }
}

export async function fetchCart(id: string): Promise<Cart | null> {
  const data = await storefront<{ cart: RawCart | null }>(CART_QUERY, { id });
  return data.cart ? toCart(data.cart) : null;
}

function unwrap(payload: MutationPayload | null | undefined): Cart | null {
  if (!payload) return null;
  if (payload.userErrors.length) {
    throw new StorefrontError(payload.userErrors.map((e) => e.message).join("; "));
  }
  return payload.cart ? toCart(payload.cart) : null;
}

export async function createCart(lines: LineInput[]): Promise<Cart> {
  const data = await storefront<{ cartCreate: MutationPayload }>(CART_CREATE_MUTATION, { lines });
  const cart = unwrap(data.cartCreate);
  if (!cart) throw new StorefrontError("Shopify did not return a cart");
  return cart;
}

export async function addLines(cartId: string, lines: LineInput[]): Promise<Cart | null> {
  const data = await storefront<{ cartLinesAdd: MutationPayload }>(CART_LINES_ADD_MUTATION, {
    cartId,
    lines,
  });
  return unwrap(data.cartLinesAdd);
}

export async function updateLine(cartId: string, lineId: string, quantity: number): Promise<Cart | null> {
  const data = await storefront<{ cartLinesUpdate: MutationPayload }>(CART_LINES_UPDATE_MUTATION, {
    cartId,
    lines: [{ id: lineId, quantity }],
  });
  return unwrap(data.cartLinesUpdate);
}

export async function removeLine(cartId: string, lineId: string): Promise<Cart | null> {
  const data = await storefront<{ cartLinesRemove: MutationPayload }>(CART_LINES_REMOVE_MUTATION, {
    cartId,
    lineIds: [lineId],
  });
  return unwrap(data.cartLinesRemove);
}
