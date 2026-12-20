"use client";

import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import type { MotionEngine } from "@/lib/motion/engine";

/**
 * Loads the motion engine (GSAP, ScrollTrigger, SplitText, Lenis) as its own
 * chunk once the page has loaded and the main thread is idle, so it never
 * competes with the LCP image or sits in the initial bundle. Nothing loads
 * for reduced motion.
 */
function afterLoadIdle(run: () => void): () => void {
  let timer = 0;
  let idle = 0;
  const schedule = () => {
    // Safari has no requestIdleCallback; the lib types assume every browser does.
    if (typeof window.requestIdleCallback === "function") {
      idle = window.requestIdleCallback(run, { timeout: 600 });
    } else {
      timer = window.setTimeout(run, 60);
    }
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  return () => {
    window.removeEventListener("load", schedule);
    window.clearTimeout(timer);
    if (idle) window.cancelIdleCallback(idle);
  };
}

export function MotionRoot() {
  const engine = useRef<MotionEngine | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    const cancelSchedule = afterLoadIdle(() => {
      import("@/lib/motion/engine")
        .then(({ startMotion }) => {
          if (!cancelled) engine.current = startMotion();
        })
        .catch(() => {
          // Motion is decoration; the page is complete without it.
          document.documentElement.classList.add("motion-late");
        });
    });
    return () => {
      cancelled = true;
      cancelSchedule();
      engine.current?.destroy();
      engine.current = null;
    };
  }, []);

  return (
    <Suspense fallback={null}>
      <RouteSync engine={engine} />
    </Suspense>
  );
}

/** Rebinds scroll effects after client-side navigation. */
function RouteSync({ engine }: { engine: { current: MotionEngine | null } }) {
  const pathname = usePathname();
  useEffect(() => {
    engine.current?.onRoute();
  }, [pathname, engine]);
  return null;
}
