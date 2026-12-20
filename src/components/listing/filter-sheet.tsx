"use client";

import { useRef, type ReactNode } from "react";
import { CloseIcon, FilterIcon } from "@/components/ui/icons";
import { buttonPrimary, iconButton } from "@/components/ui/styles";

/** Phones and tablets: filters in a slide-over sheet built on <dialog>. */
export function FilterSheet({
  activeCount,
  total,
  children,
}: {
  activeCount: number;
  total: number;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex h-10 items-center gap-2 rounded-[3px] border border-stone px-3 text-[0.9375rem]"
        aria-haspopup="dialog"
      >
        <FilterIcon size={18} />
        Filter
        {activeCount ? <span className="text-ink-soft tabular">({activeCount})</span> : null}
      </button>
      <dialog
        data-lenis-prevent
        ref={dialog}
        className="sheet"
        data-side="left"
        aria-labelledby="filter-sheet-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-stone py-3 pr-3 pl-6">
            <h2 id="filter-sheet-title" className="font-display text-2xl">
              Filter
            </h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className={iconButton}
              aria-label="Close filters"
              autoFocus
            >
              <CloseIcon />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-6">{children}</div>
          <div className="border-t border-stone px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button type="button" onClick={() => dialog.current?.close()} className={`${buttonPrimary} w-full`}>
              Show {total} {total === 1 ? "piece" : "pieces"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
