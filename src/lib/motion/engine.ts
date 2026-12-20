import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

/**
 * Stillroom's motion layer: "a quiet room, revealed slowly".
 *
 * Loaded as its own chunk after hydration (see MotionRoot). Pages opt in with
 * data attributes, so Server Components stay free of client code:
 *   [data-motion="hero"]   headline lines rise out of masks; layered parallax
 *   [data-motion="rooms"]  clip reveals staggered by position, inner parallax,
 *                          pointer depth on desktop
 *   [data-motion="card"]   subtle inner-image parallax in product grids
 * Lenis smooths wheel scrolling and drives ScrollTrigger; it stops while any
 * <dialog> is open so dialog scrolling and focus are untouched.
 */

gsap.registerPlugin(ScrollTrigger, SplitText);

declare global {
  interface Window {
    __stillroomMotion?: boolean;
  }
}

export type MotionEngine = { onRoute(): void; destroy(): void };

type Cleanup = () => void;

const FINE_POINTER = "(hover: hover) and (pointer: fine)";

function isShown(el: Element): boolean {
  // Routes kept alive by React Activity are display:none and have no boxes.
  return el.isConnected && el.getClientRects().length > 0;
}

/* ----------------------------------------------------------------- Hero */

function bindHero(root: HTMLElement, firstLoad: boolean): Cleanup {
  const title = root.querySelector<HTMLElement>("[data-hero-title]");
  const frame = root.querySelector<HTMLElement>("[data-hero-frame]");
  const drift = root.querySelector<HTMLElement>("[data-hero-drift]");
  const caption = root.querySelector<HTMLElement>("[data-hero-caption]");
  const late = document.documentElement.classList.contains("motion-late");
  let split: SplitText | null = null;

  const ctx = gsap.context(() => {
    if (title && !late) {
      // Overlap the doors: they start ~0.08 s after first paint and run 1.3 s.
      const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
      const sincePaint = (performance.now() - fcp) / 1000;
      const delay = firstLoad ? gsap.utils.clamp(0, 0.5, 0.55 - sincePaint) : 0.3;

      split = SplitText.create(title, {
        type: "lines",
        mask: "lines",
        linesClass: "hero-line",
        autoSplit: true,
        onSplit(self) {
          title.dataset.split = "true";
          return gsap.from(self.lines, {
            yPercent: 112,
            rotate: 1.5,
            transformOrigin: "0% 100%",
            duration: 1.5,
            ease: "expo.out",
            stagger: 0.13,
            delay,
          });
        },
      });
    } else if (title) {
      title.dataset.split = "true";
    }

    // Layered parallax: the photo lags the page, the headline leads it, the
    // caption drifts on its own plane, and the photo shifts inside its frame.
    // Smaller on phones.
    const mm = gsap.matchMedia();
    mm.add({ wide: "(min-width: 768px)", narrow: "(max-width: 767.98px)" }, (context) => {
      const wide = Boolean(context.conditions?.wide);
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: true },
      });
      if (frame) tl.to(frame, { y: wide ? 120 : 44 }, 0);
      if (drift) tl.to(drift, { yPercent: wide ? -7 : -4 }, 0);
      if (title) tl.to(title, { y: wide ? -80 : -26 }, 0);
      // The caption trails a little further than the photo, so the gap opens and never overlaps.
      if (caption) tl.to(caption, { y: wide ? 150 : 56 }, 0);
    });
  }, root);

  return () => {
    split?.revert();
    ctx.revert();
  };
}

/* ---------------------------------------------------------------- Rooms */

function bindRooms(list: HTMLElement): Cleanup {
  const tiles = [...list.querySelectorAll<HTMLElement>("[data-room-tile]")];
  const listeners: Cleanup[] = [];

  const ctx = gsap.context(() => {
    const viewport = window.innerHeight;
    const hidden: HTMLElement[] = [];

    tiles.forEach((tile, index) => {
      const frame = tile.querySelector<HTMLElement>("[data-room-frame]");
      const plane = tile.querySelector<HTMLElement>("[data-room-parallax]");
      const depth = tile.querySelector<HTMLElement>("[data-room-depth]");
      if (!frame || !plane || !depth) return;

      // Alternate tiles sit on deeper planes and move further.
      const travel = index % 2 === 0 ? 5 : 8;
      gsap.fromTo(
        plane,
        { yPercent: -travel },
        {
          yPercent: travel,
          ease: "none",
          scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true },
        },
      );

      // Reveal only what starts below the fold; never hide something already on screen.
      if (frame.getBoundingClientRect().top > viewport * 0.9) {
        gsap.set(frame, { clipPath: index % 2 === 0 ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)" });
        gsap.set(depth, { scale: 1.24 });
        hidden.push(frame);
      }

      if (window.matchMedia(FINE_POINTER).matches) {
        const toX = gsap.quickTo(depth, "x", { duration: 0.9, ease: "power3.out" });
        const toY = gsap.quickTo(depth, "y", { duration: 0.9, ease: "power3.out" });
        const move = (event: PointerEvent) => {
          const rect = frame.getBoundingClientRect();
          // Opposite the cursor, a few pixels: the photo sits behind the frame.
          toX(((event.clientX - rect.left) / rect.width - 0.5) * -14);
          toY(((event.clientY - rect.top) / rect.height - 0.5) * -14);
        };
        const leave = () => {
          toX(0);
          toY(0);
        };
        tile.addEventListener("pointermove", move);
        tile.addEventListener("pointerleave", leave);
        listeners.push(() => {
          tile.removeEventListener("pointermove", move);
          tile.removeEventListener("pointerleave", leave);
        });
      }
    });

    if (hidden.length) {
      ScrollTrigger.batch(hidden, {
        start: "top 88%",
        once: true,
        onEnter: (batch) => {
          // Stagger by layout position (left to right), not DOM order.
          const ordered = (batch as HTMLElement[]).sort(
            (a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left,
          );
          // Created after the context ran, so add them to it for cleanup.
          ctx.add(() => {
            ordered.forEach((frame, i) => {
              const depth = frame.querySelector<HTMLElement>("[data-room-depth]");
              const delay = i * 0.16;
              gsap.to(frame, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.45, ease: "power4.out", delay });
              if (depth) gsap.to(depth, { scale: 1.06, duration: 2.1, ease: "expo.out", delay });
            });
          });
        },
      });
    }
  }, list);

  return () => {
    listeners.forEach((off) => off());
    ctx.revert();
  };
}

/* ---------------------------------------------------------------- Cards */

function bindCard(card: HTMLElement): Cleanup {
  const plane = card.querySelector<HTMLElement>("[data-card-parallax]");
  if (!plane) return () => {};
  const ctx = gsap.context(() => {
    gsap.fromTo(
      plane,
      { yPercent: -3.5 },
      {
        yPercent: 3.5,
        ease: "none",
        scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: true },
      },
    );
  }, card);
  return () => ctx.revert();
}

/* --------------------------------------------------------------- Engine */

export function startMotion(): MotionEngine {
  window.__stillroomMotion = true;

  const lenis = new Lenis({
    lerp: 0.09,
    stopInertiaOnNavigate: true,
    // Anything inside a dialog scrolls natively.
    prevent: (node) => node instanceof Element && node.closest("dialog") !== null,
  });
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  // Stop smooth scroll while any dialog is open (drawer, search, lightbox, filters).
  const syncDialogs = () => (document.querySelector("dialog[open]") ? lenis.stop() : lenis.start());
  const dialogs = new MutationObserver(syncDialogs);
  dialogs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });

  const bound = new Map<Element, Cleanup>();
  let scans = 0;

  const scan = () => {
    const firstLoad = scans === 0;
    scans += 1;
    for (const [el, cleanup] of bound) {
      if (!isShown(el)) {
        cleanup();
        bound.delete(el);
      }
    }
    const bind = (selector: string, fn: (el: HTMLElement) => Cleanup) => {
      document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
        if (!bound.has(el) && isShown(el)) bound.set(el, fn(el));
      });
    };
    bind('[data-motion="hero"]', (el) => bindHero(el, firstLoad));
    bind('[data-motion="rooms"]', bindRooms);
    bind('[data-motion="card"]', bindCard);
    ScrollTrigger.refresh();
  };

  // Streaming, "show more" and filter changes add cards after the first scan.
  let pending = 0;
  const schedule = () => {
    window.clearTimeout(pending);
    pending = window.setTimeout(scan, 120);
  };
  const main = document.getElementById("main") ?? document.body;
  const mutations = new MutationObserver(schedule);
  mutations.observe(main, { childList: true, subtree: true });

  scan();

  return {
    onRoute() {
      lenis.resize();
      schedule();
    },
    destroy() {
      window.clearTimeout(pending);
      mutations.disconnect();
      dialogs.disconnect();
      bound.forEach((cleanup) => cleanup());
      bound.clear();
      gsap.ticker.remove(tick);
      lenis.destroy();
      window.__stillroomMotion = false;
    },
  };
}
