"use client";

import { useEffect, useRef, type ReactNode } from "react";

type NetworkInformation = { saveData?: boolean };

function wantsStaticStudy(): boolean {
  const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    Boolean(connection?.saveData) ||
    typeof WebGL2RenderingContext === "undefined"
  );
}

/**
 * Wraps the finish links. When the band comes within ~600px of the viewport,
 * imports the three.js scene (its own chunk) and mounts it behind the links.
 * Stays the static CSS version for reduced motion, Save-Data or no WebGL.
 */
export function StudyStage({ className, children }: { className?: string; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el || wantsStaticStudy()) return;
    let dispose: (() => void) | null = null;
    let cancelled = false;

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        near.disconnect();
        import("@/lib/three/material-study-scene")
          .then(({ mountMaterialStudy }) => {
            if (!cancelled) dispose = mountMaterialStudy(el);
          })
          .catch(() => {
            // Keep the CSS chips.
          });
      },
      { rootMargin: "600px 0px" },
    );
    near.observe(el);

    return () => {
      cancelled = true;
      near.disconnect();
      dispose?.();
    };
  }, []);

  return (
    <div ref={stage} className={className} data-study-stage>
      {children}
    </div>
  );
}
