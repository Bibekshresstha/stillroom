"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState } from "react";
import { useCartActions } from "@/components/cart/cart-context";
import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import { buttonAccent } from "@/components/ui/styles";
import { MAX_LINE_QUANTITY } from "@/lib/cart-ops";
import { flyToCart } from "@/lib/motion/fly-to-cart";
import { formatMoney } from "@/lib/money";
import type { Product, ShopImage, Variant } from "@/lib/shopify/types";
import { slugify } from "@/lib/slug";
import { swatchColor } from "@/lib/swatches";
import {
  defaultVariant,
  findVariant,
  optionValueStates,
  resolveVariant,
  selectionOf,
  selectionToSearch,
} from "@/lib/variants";

export type BuyBoxProduct = Pick<Product, "handle" | "title" | "options" | "variants"> & {
  image: ShopImage | null;
  variantsSharePhoto?: boolean;
};

type ViewProps = { product: BuyBoxProduct; variant: Variant | undefined };

function showVariant(product: BuyBoxProduct, next: Variant) {
  // replaceState keeps the static page (no server round trip) and Next.js
  // syncs it into useSearchParams, which re-renders the buy box.
  const url = `${window.location.pathname}${selectionToSearch(product, next.selectedOptions)}`;
  window.history.replaceState(null, "", url);
}

/** The option values checked in the form right now, which may predate hydration. */
function checkedSelection(form: HTMLFormElement, product: BuyBoxProduct): Record<string, string> {
  const data = new FormData(form);
  const picked: Record<string, string> = {};
  for (const option of product.options) {
    const value = data.get(`option:${option.name}`);
    if (typeof value === "string") picked[option.name] = value;
  }
  return picked;
}

function OptionPicker({ product, variant, form }: ViewProps & { form: React.RefObject<HTMLFormElement | null> }) {
  const selection = variant ? selectionOf(variant) : {};
  const baseId = useId();

  function choose(optionName: string, value: string) {
    const next = findVariant(product, { ...selection, [optionName]: value });
    if (next) showVariant(product, next);
  }

  // A finish tapped on a slow phone before the page hydrated is checked in the
  // DOM but unknown to React. Adopt it, so the label, the URL and the cart all
  // agree with what the shopper sees selected.
  useEffect(() => {
    if (!form.current) return;
    const picked = checkedSelection(form.current, product);
    const differs = Object.entries(picked).some(([name, value]) => selection[name] !== value);
    if (!differs) return;
    const next = findVariant(product, { ...selection, ...picked });
    if (next) showVariant(product, next);
    // Runs once, on hydration; later changes come through onChange.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      {product.options
        .filter((option) => option.values.length > 1)
        .map((option) => {
          const states = optionValueStates(product, selection, option.name);
          const chosen = selection[option.name];
          return (
            <fieldset key={option.name} className="mt-7">
              <legend className="text-[0.9375rem]">
                {option.name}
                {chosen ? <span className="text-ink-soft">: {chosen}</span> : null}
              </legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {states.map((state) => {
                  const id = `${baseId}-${slugify(option.name)}-${slugify(state.value)}`;
                  const color = swatchColor(state.value);
                  return (
                    <div key={state.value}>
                      <input
                        type="radio"
                        id={id}
                        name={`option:${option.name}`}
                        value={state.value}
                        checked={chosen === state.value}
                        disabled={!state.exists}
                        onChange={() => choose(option.name, state.value)}
                        className="peer sr-only"
                      />
                      <label
                        htmlFor={id}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[3px] border border-stone px-4 text-[0.9375rem] transition-colors duration-200 select-none peer-checked:border-ink peer-checked:bg-white/50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-walnut peer-disabled:cursor-not-allowed peer-disabled:opacity-40 hover:border-ink/50"
                      >
                        {color ? (
                          <span
                            className="size-4 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]"
                            style={{ backgroundColor: color }}
                            aria-hidden="true"
                          />
                        ) : null}
                        <span className={state.available ? undefined : "line-through decoration-ink-soft"}>
                          {state.value}
                        </span>
                        {!state.available && state.exists ? <span className="sr-only">(sold out)</span> : null}
                      </label>
                    </div>
                  );
                })}
              </div>
              {product.variantsSharePhoto ? (
                // The catalog has one photo per piece, so the gallery can't switch with the choice.
                <p className="mt-2.5 text-sm text-ink-soft">
                  Photos show one {option.name.toLowerCase()}; yours is made in the one you choose.
                </p>
              ) : null}
            </fieldset>
          );
        })}
    </>
  );
}

function BuyBoxView({ product, variant }: ViewProps) {
  const { add, open } = useCartActions();
  const [quantity, setQuantity] = useState(1);
  const qtyId = useId();
  const mainButton = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);

  // Sticky add-to-cart on phones. A scroll check (not IntersectionObserver):
  // a fast fling or a restored scroll position can jump past the button
  // without ever crossing it.
  useEffect(() => {
    const target = mainButton.current;
    if (!target) return;
    let frame = 0;
    const footer = document.querySelector("footer");
    const update = () => {
      frame = 0;
      // Shown whenever the main button is off screen: below it on first load
      // (so buying is possible without scrolling), above it after scrolling.
      const rect = target.getBoundingClientRect();
      const offscreen = rect.bottom < 0 || rect.top > window.innerHeight;
      // Step aside once the footer is on screen so its links stay readable.
      const atFooter = footer ? footer.getBoundingClientRect().top < window.innerHeight : false;
      setShowBar(offscreen && !atFooter);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const available = Boolean(variant?.availableForSale);

  const form = useRef<HTMLFormElement>(null);
  const flying = useRef(false);

  // A form action, so a tap that lands before hydration is replayed by React
  // instead of lost. The variant comes from the checked radios in the form,
  // which is exactly what the shopper sees selected.
  function addToCart(data: FormData) {
    if (flying.current) return; // an impatient second tap while the first is landing
    const picked: Record<string, string> = {};
    for (const option of product.options) {
      const value = data.get(`option:${option.name}`);
      if (typeof value === "string") picked[option.name] = value;
    }
    const chosen = findVariant(product, { ...(variant ? selectionOf(variant) : {}), ...picked }) ?? variant;
    if (!chosen?.availableForSale) return;
    const amount = Math.min(MAX_LINE_QUANTITY, Math.max(1, Number(data.get("quantity")) || 1));
    // Add first: the cart is right even if the shopper leaves mid-flight.
    add(
      {
        id: chosen.id,
        title: chosen.title,
        price: chosen.price,
        selectedOptions: chosen.selectedOptions,
        image: product.image,
        product: { handle: product.handle, title: product.title },
      },
      amount,
    );
    flying.current = true;
    // Then the photo flies into the header cart and the drawer slides in.
    // Without motion (or off screen) the drawer opens at once.
    flyToCart(document.querySelector<HTMLElement>("[data-fly-source]"), (flew) => {
      flying.current = false;
      if (flew) window.setTimeout(open, 220);
      else open();
    });
  }

  const price = variant ? formatMoney(variant.price) : "";
  const compareAt =
    variant?.compareAtPrice && variant.compareAtPrice.amount > variant.price.amount ? variant.compareAtPrice : null;

  return (
    <form ref={form} action={addToCart}>
      <input type="hidden" name="quantity" value={quantity} />
      <p className="mt-4 flex items-baseline gap-3 text-xl tabular" data-testid="product-price">
        <span>{price}</span>
        {compareAt ? (
          <s className="text-base text-ink-soft">
            <span className="sr-only">Was </span>
            {formatMoney(compareAt)}
          </s>
        ) : null}
      </p>
      <p className="mt-1 flex items-center gap-2 text-sm text-ink-soft">
        <span className={`size-2 rounded-full ${available ? "bg-sage" : "bg-stone"}`} aria-hidden="true" />
        {available ? "Made to order. Ships in 4 to 6 weeks." : "Sold out in this option."}
      </p>

      <OptionPicker product={product} variant={variant} form={form} />

      <div className="mt-7 flex gap-3" ref={mainButton}>
        <div className="flex shrink-0 flex-col">
          <span id={qtyId} className="sr-only">
            Quantity
          </span>
          <div
            className="inline-flex h-12 items-center rounded-[3px] border border-stone"
            role="group"
            aria-labelledby={qtyId}
          >
            <button
              type="button"
              className="inline-flex size-12 items-center justify-center aria-disabled:text-ink/30"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-disabled={quantity <= 1}
              aria-label="Decrease quantity"
            >
              <MinusIcon size={16} />
            </button>
            <output className="min-w-8 text-center tabular" aria-live="polite">
              {quantity}
            </output>
            <button
              type="button"
              className="inline-flex size-12 items-center justify-center aria-disabled:text-ink/30"
              onClick={() => setQuantity((q) => Math.min(MAX_LINE_QUANTITY, q + 1))}
              aria-disabled={quantity >= MAX_LINE_QUANTITY}
              aria-label="Increase quantity"
            >
              <PlusIcon size={16} />
            </button>
          </div>
        </div>
        <button type="submit" disabled={!available} className={`${buttonAccent} flex-1`} data-testid="add-to-cart">
          {available ? "Add to cart" : "Sold out"}
        </button>
      </div>

      <div
        className={`fixed inset-x-0 bottom-0 z-20 border-t border-stone bg-paper/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm transition-[translate,visibility] duration-200 md:hidden ${showBar ? "visible translate-y-0" : "invisible translate-y-full"}`}
        inert={!showBar}
        data-testid="sticky-add-to-cart"
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{product.title}</p>
            <p className="text-sm text-ink-soft tabular">
              {price}
              {variant && product.variants.length > 1 ? `, ${variant.title}` : ""}
            </p>
          </div>
          <button type="submit" disabled={!available} className={`${buttonAccent} shrink-0 px-5`}>
            {available ? "Add to cart" : "Sold out"}
          </button>
        </div>
      </div>
    </form>
  );
}

function BuyBoxFromUrl({ product }: { product: BuyBoxProduct }) {
  const params = useSearchParams();
  return <BuyBoxView product={product} variant={resolveVariant(product, params)} />;
}

/**
 * The product page stays fully static: the server renders the default
 * variant (the Suspense fallback), and the browser swaps in the variant
 * from the URL. Both render the same layout, so nothing shifts.
 */
export function BuyBox({ product }: { product: BuyBoxProduct }) {
  return (
    <Suspense fallback={<BuyBoxView product={product} variant={defaultVariant(product)} />}>
      <BuyBoxFromUrl product={product} />
    </Suspense>
  );
}
