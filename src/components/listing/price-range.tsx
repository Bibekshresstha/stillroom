"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/money";
import { priceScale, STEPS } from "@/lib/price-scale";

type Props = {
  idPrefix: string;
  bounds: { min: number; max: number; currencyCode: string; histogram: number[] };
  /** The active filter; null means "no limit" on that side. */
  value: { min: number | null; max: number | null };
  onCommit: (min: number | null, max: number | null) => void;
};

/** Thumbs never get closer than this many steps, so both stay grabbable. */
const GAP = 50;

/**
 * A two-thumb price slider. Each thumb's price rides along under it while it
 * drags; when the thumbs meet, the two labels merge into one range. The
 * filter applies when the thumb is let go (keyboard steps are debounced).
 *
 * Built on two native range inputs, so keyboard, touch and screen readers
 * work as they do for any slider.
 */
export function PriceRange({ idPrefix, bounds, value, onCommit }: Props) {
  const scale = priceScale(bounds.min, bounds.max);
  const position = (v: { min: number | null; max: number | null }) => ({
    lo: v.min === null ? 0 : scale.toPosition(v.min),
    hi: v.max === null ? STEPS : scale.toPosition(v.max),
  });

  const [{ lo, hi }, setRange] = useState(() => position(value));
  // What the commit timer reads; kept current after each render.
  const latest = useRef({ lo, hi });
  const dragging = useRef(false);
  const commitTimer = useRef(0);
  const loInput = useRef<HTMLInputElement>(null);
  const hiInput = useRef<HTMLInputElement>(null);
  const loLabel = useRef<HTMLSpanElement>(null);
  const hiLabel = useRef<HTMLSpanElement>(null);
  const [merged, setMerged] = useState(false);
  const descId = useId();

  const money = (n: number) => formatMoney({ amount: n, currencyCode: bounds.currencyCode });
  const loPrice = scale.toPrice(lo);
  const hiPrice = scale.toPrice(hi);

  // Follow the URL when it changes from outside (a removed chip, Back, Clear all).
  useEffect(() => {
    if (!dragging.current) setRange(position(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.min, value.max, bounds.min, bounds.max]);

  // Commit on release. `change` fires when a pointer lets go and on each
  // keyboard step; the short delay folds a held arrow key into one request.
  useEffect(() => {
    const inputs = [loInput.current, hiInput.current].filter((el): el is HTMLInputElement => el !== null);
    const commit = () => {
      dragging.current = false;
      window.clearTimeout(commitTimer.current);
      commitTimer.current = window.setTimeout(() => {
        const { lo: l, hi: h } = latest.current;
        onCommit(l <= 0 ? null : scale.toPrice(l), h >= STEPS ? null : scale.toPrice(h));
      }, 250);
    };
    const start = () => {
      dragging.current = true;
    };
    for (const input of inputs) {
      input.addEventListener("change", commit);
      input.addEventListener("pointerdown", start);
    }
    // A thumb dragged on a slow phone before hydration: adopt it.
    const domLo = Number(loInput.current?.value ?? 0);
    const domHi = Number(hiInput.current?.value ?? STEPS);
    if (domLo !== latest.current.lo || domHi !== latest.current.hi) {
      setRange({ lo: domLo, hi: domHi });
      latest.current = { lo: domLo, hi: domHi };
      commit();
    }
    return () => {
      for (const input of inputs) {
        input.removeEventListener("change", commit);
        input.removeEventListener("pointerdown", start);
      }
      window.clearTimeout(commitTimer.current);
    };
    // onCommit and scale are recreated each render; latest.current carries the values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    latest.current = { lo, hi };
  }, [lo, hi]);

  // Merge the two labels into one when they would touch.
  useLayoutEffect(() => {
    const a = loLabel.current?.getBoundingClientRect();
    const b = hiLabel.current?.getBoundingClientRect();
    if (a && b) setMerged(a.right + 8 > b.left);
  }, [lo, hi]);

  const pLo = lo / STEPS;
  const pHi = hi / STEPS;
  // Thumb centres travel from half a thumb in to half a thumb from the end.
  const at = (p: number) => `calc(var(--thumb) / 2 + (100% - var(--thumb)) * ${p})`;
  // Anchoring each label by its own position keeps it inside the track at both ends.
  // The thumb then sits p of the way along its label, which is where the tick points.
  const label = (p: number) =>
    ({
      left: at(p),
      transform: `translateX(${-p * 100}%)`,
      ["--tick" as string]: `${p * 100}%`,
    }) as React.CSSProperties;
  const peak = Math.max(1, ...bounds.histogram);

  return (
    <div className="price-range mt-4" data-testid="price-range">
      <p id={descId} className="sr-only">
        Prices in this list run from {money(bounds.min)} to {money(bounds.max)}.
      </p>

      {/* Where the pieces are: bars inside the chosen range go dark. */}
      <div className="flex h-10 items-end gap-[2px] px-[calc(var(--thumb)/2)]" aria-hidden="true">
        {bounds.histogram.map((count, i) => {
          const mid = (i + 0.5) / bounds.histogram.length;
          const inside = mid >= pLo && mid <= pHi;
          return (
            <span
              key={i}
              className={`flex-1 rounded-t-[1px] transition-colors duration-200 ${inside ? "bg-ink/70" : "bg-stone"}`}
              style={{ height: count ? `${Math.max(8, (count / peak) * 100)}%` : "2px" }}
            />
          );
        })}
      </div>

      <div className="relative h-[var(--thumb)]">
        <span className="absolute inset-x-[calc(var(--thumb)/2)] top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-stone" />
        <span
          className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-walnut"
          style={{ left: at(pLo), right: `calc(var(--thumb) / 2 + (100% - var(--thumb)) * ${1 - pHi})` }}
        />
        <input
          ref={loInput}
          id={`${idPrefix}-price-min`}
          type="range"
          min={0}
          max={STEPS}
          step={1}
          value={lo}
          onChange={(e) => setRange((r) => ({ lo: Math.min(Number(e.target.value), r.hi - GAP), hi: r.hi }))}
          aria-label="Minimum price"
          aria-valuetext={lo <= 0 ? `${money(loPrice)}, the lowest price` : money(loPrice)}
          aria-describedby={descId}
          // On top when it sits on the right half, so a thumb parked at the far end can still be dragged back.
          style={{ zIndex: pLo > 0.5 ? 3 : 2 }}
        />
        <input
          ref={hiInput}
          id={`${idPrefix}-price-max`}
          type="range"
          min={0}
          max={STEPS}
          step={1}
          value={hi}
          onChange={(e) => setRange((r) => ({ lo: r.lo, hi: Math.max(Number(e.target.value), r.lo + GAP) }))}
          aria-label="Maximum price"
          aria-valuetext={hi >= STEPS ? `${money(hiPrice)}, the highest price` : money(hiPrice)}
          aria-describedby={descId}
          style={{ zIndex: pLo > 0.5 ? 2 : 3 }}
        />
      </div>

      {/* Live prices under the thumbs; decorative copies of the inputs' values. */}
      <div className="relative mt-2 h-6 text-[0.8125rem] text-ink tabular" aria-hidden="true">
        <span ref={loLabel} className={`price-tag ${merged ? "invisible" : ""}`} style={label(pLo)}>
          {money(loPrice)}
        </span>
        <span ref={hiLabel} className={`price-tag ${merged ? "invisible" : ""}`} style={label(pHi)}>
          {money(hiPrice)}
        </span>
        {merged ? (
          <span className="price-tag" style={label((pLo + pHi) / 2)}>
            {money(loPrice)} – {money(hiPrice)}
          </span>
        ) : null}
      </div>
    </div>
  );
}
