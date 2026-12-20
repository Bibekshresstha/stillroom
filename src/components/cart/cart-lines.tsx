"use client";

import Image from "next/image";
import Link from "next/link";
import type { MouseEvent } from "react";
import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import { MAX_LINE_QUANTITY } from "@/lib/cart-ops";
import { formatMoney } from "@/lib/money";
import type { Cart, CartLine } from "@/lib/shopify/types";
import { selectedOptionsToSearch } from "@/lib/variants";
import { useCartActions } from "./cart-context";

function variantLabel(line: CartLine) {
  return line.merchandise.selectedOptions
    .filter((o) => o.value !== "Default Title")
    .map((o) => `${o.name}: ${o.value}`)
    .join(", ");
}

/** Move focus somewhere stable when the focused line disappears. */
function focusCartHeading(event: MouseEvent<HTMLElement>) {
  const root = event.currentTarget.closest("[data-cart-root]");
  root?.querySelector<HTMLElement>("[data-cart-focus]")?.focus();
}

const stepButton =
  "inline-flex size-10 items-center justify-center text-ink aria-disabled:cursor-not-allowed aria-disabled:text-ink/30";

function LineItem({ line, onNavigate, imageSize }: { line: CartLine; onNavigate?: () => void; imageSize: number }) {
  const { setQuantity, remove } = useCartActions();
  const title = line.merchandise.product.title;
  // Lines added optimistically have no Shopify id yet; lock them until they do.
  const locked = line.id.startsWith("optimistic:");
  const variant = variantLabel(line);
  const canDecrease = !locked && line.quantity > 1;
  const canIncrease = !locked && line.quantity < MAX_LINE_QUANTITY;

  return (
    <li className="flex gap-4 py-5" data-testid="cart-line">
      <div className="relative aspect-[3/4] shrink-0 overflow-hidden bg-paper-deep" style={{ width: imageSize }}>
        {line.merchandise.image ? (
          <Image src={line.merchandise.image.url} alt="" fill sizes={`${imageSize}px`} className="object-cover" />
        ) : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/products/${line.merchandise.product.handle}${selectedOptionsToSearch(line.merchandise.selectedOptions)}`}
              onClick={onNavigate}
              className="text-[0.9375rem] leading-snug font-medium hover:text-walnut-deep"
            >
              {title}
            </Link>
            {variant ? <p className="mt-0.5 text-sm text-ink-soft">{variant}</p> : null}
          </div>
          <p className="shrink-0 text-[0.9375rem] tabular" data-testid="line-total">
            {formatMoney(line.total)}
          </p>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <div
            className="inline-flex h-10 items-center rounded-[3px] border border-stone"
            role="group"
            aria-label={`Quantity of ${title}`}
          >
            <button
              type="button"
              className={stepButton}
              onClick={() => canDecrease && setQuantity(line.id, line.quantity - 1)}
              aria-disabled={!canDecrease}
              aria-label={`Decrease quantity of ${title}`}
            >
              <MinusIcon size={16} />
            </button>
            <output className="min-w-8 text-center text-sm tabular" data-testid="line-quantity">
              {line.quantity}
            </output>
            <button
              type="button"
              className={stepButton}
              onClick={() => canIncrease && setQuantity(line.id, line.quantity + 1)}
              aria-disabled={!canIncrease}
              aria-label={`Increase quantity of ${title}`}
            >
              <PlusIcon size={16} />
            </button>
          </div>
          <button
            type="button"
            onClick={(event) => {
              if (locked) return;
              focusCartHeading(event);
              remove(line.id);
            }}
            aria-disabled={locked}
            className="py-2 text-sm text-ink-soft underline decoration-stone underline-offset-4 hover:text-ink aria-disabled:opacity-50"
            aria-label={`Remove ${title} from cart`}
          >
            Remove
          </button>
        </div>
      </div>
    </li>
  );
}

export function CartLines({
  cart,
  onNavigate,
  imageSize = 84,
}: {
  cart: Cart;
  onNavigate?: () => void;
  imageSize?: number;
}) {
  return (
    <ul className="divide-y divide-stone" aria-label="Items in your cart">
      {cart.lines.map((line) => (
        // Keyed by variant so the optimistic line and the real one are the same element.
        <LineItem key={line.merchandise.id} line={line} onNavigate={onNavigate} imageSize={imageSize} />
      ))}
    </ul>
  );
}
