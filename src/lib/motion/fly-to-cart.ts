/**
 * "Fly to cart": a FLIP animation with the Web Animations API (no library).
 * First: a copy of the product photo sits exactly over the gallery image.
 * Last:  the header cart icon. Invert + play: one transform tween along a
 * slight arc, shrinking into the icon. `done(flew)` runs when it lands, or
 * at once when the flight can't or shouldn't happen.
 */
export function flyToCart(source: HTMLElement | null, done: (flew: boolean) => void): void {
  const target = document.querySelector<HTMLElement>("[data-cart-icon]");
  const image = source?.querySelector("img");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !source || !target || !image || typeof source.animate !== "function") return done(false);

  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const onScreen = (r: DOMRect) => r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
  // Phones scroll the header away; skip the flight rather than fly off screen.
  if (!onScreen(from) || !onScreen(to)) return done(false);

  const clone = document.createElement("div");
  clone.setAttribute("aria-hidden", "true");
  Object.assign(clone.style, {
    position: "fixed",
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    backgroundImage: `url("${image.currentSrc || image.src}")`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    zIndex: "70",
    pointerEvents: "none",
    willChange: "transform, opacity",
    boxShadow: "0 30px 60px -30px rgb(30 28 25 / 0.45)",
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.append(clone);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const end = 34 / from.width;
  const lift = Math.min(90, Math.abs(dy) * 0.35 + 30);

  const flight = clone.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1, borderRadius: "2px" },
      { transform: `translate(0, -10px) scale(0.92)`, opacity: 1, offset: 0.14 },
      {
        transform: `translate(${dx * 0.55}px, ${dy * 0.55 - lift}px) scale(${0.25 + end})`,
        opacity: 1,
        offset: 0.6,
      },
      { transform: `translate(${dx}px, ${dy}px) scale(${end})`, opacity: 0.2, borderRadius: "40%" },
    ],
    { duration: 880, easing: "cubic-bezier(0.55, 0, 0.25, 1)", fill: "forwards" },
  );
  const land = () => {
    clone.remove();
    done(true);
  };
  flight.onfinish = land;
  flight.oncancel = land;
}
