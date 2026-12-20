import Link from "next/link";
import { swatchColor, WOOD_FINISHES } from "@/lib/swatches";
import { StudyStage } from "./study-stage";

const TILT = ["-rotate-[5deg] translate-y-2", "rotate-[1.5deg]", "rotate-[6deg] translate-y-4"];
const OPTION_KEY = "wood-finish";

/**
 * "Material study": the three wood finishes as bevelled slabs in WebGL.
 *
 * Server-rendered as CSS finish chips (the static version for reduced motion,
 * no WebGL or Save-Data), with real links as the keyboard and pointer
 * targets. <StudyStage> lazy-loads the three.js scene near the viewport and
 * draws the slabs behind these same links.
 */
export function MaterialStudy({ diningHandle }: { diningHandle: string }) {
  return (
    <section className="mt-24 overflow-hidden bg-paper-deep py-20 md:mt-36 md:py-28" aria-labelledby="finishes-title">
      <div className="shell grid grid-cols-[minmax(0,1fr)] items-center gap-14 md:grid-cols-12 md:gap-x-10">
        <div className="md:col-span-5 lg:col-span-4">
          <h2 id="finishes-title" className="font-display text-headline">
            Three woods, finished by hand
          </h2>
          <p className="mt-5 max-w-[38ch] text-ink-soft">
            Every dining table and chair is made to order in White Oak, Walnut or Ebonized Ash. Pick a sample to see the
            pieces in that finish.
          </p>
        </div>

        <StudyStage className="relative mx-auto w-full max-w-[40rem] md:col-span-7 lg:col-span-8">
          <ul className="relative z-10 grid grid-cols-3 items-start gap-x-4 sm:gap-x-8 lg:gap-x-12">
            {WOOD_FINISHES.map((finish, index) => (
              <li key={finish.slug} className="mx-auto w-full max-w-44 min-w-0">
                <Link
                  href={`/collections/${diningHandle}?${OPTION_KEY}=${finish.slug}`}
                  className="group block focus-visible:outline-offset-8"
                  data-study-link={index}
                >
                  <span
                    className={`relative block aspect-[5/8] rounded-[6px] grain shadow-[0_18px_30px_-18px_rgb(30_28_25/0.55),inset_0_0_0_1px_rgb(0_0_0/0.08)] transition-transform duration-[250ms] ease-[var(--ease-calm)] group-hover:-translate-y-2 group-hover:rotate-0 group-focus-visible:-translate-y-2 group-focus-visible:rotate-0 ${TILT[index] ?? ""}`}
                    style={{ backgroundColor: swatchColor(finish.name) }}
                    aria-hidden="true"
                    data-study-chip
                  >
                    {/* The drilled hole the sample ring passes through. */}
                    <span className="absolute top-3.5 left-1/2 size-3.5 -translate-x-1/2 rounded-full bg-paper-deep shadow-[inset_0_1px_2px_rgb(0_0_0/0.35)] sm:top-5 sm:size-4" />
                  </span>
                  <span className="mt-6 block font-display text-xl leading-tight group-hover:text-walnut-deep sm:text-2xl">
                    {finish.name}
                  </span>
                  <span className="mt-1 block text-sm leading-snug text-ink-soft" data-study-note>
                    {finish.note}
                  </span>
                  <span className="sr-only">Shop dining pieces in {finish.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </StudyStage>
      </div>
    </section>
  );
}
