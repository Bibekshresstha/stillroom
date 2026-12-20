"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CloseIcon, SearchIcon } from "@/components/ui/icons";
import { iconButton } from "@/components/ui/styles";
import { formatMoney } from "@/lib/money";
import type { PredictiveResult } from "@/lib/shopify/types";

type Option = { id: string; href: string; kind: "product" | "room" | "all"; label: string };

const EMPTY: PredictiveResult = { products: [], collections: [] };
const DEBOUNCE_MS = 140;

function toOptions(query: string, result: PredictiveResult, baseId: string): Option[] {
  const options: Option[] = [
    ...result.products.map((p, i) => ({
      id: `${baseId}-p${i}`,
      href: `/products/${p.handle}`,
      kind: "product" as const,
      label: p.title,
    })),
    ...result.collections.map((c, i) => ({
      id: `${baseId}-c${i}`,
      href: `/collections/${c.handle}`,
      kind: "room" as const,
      label: c.name,
    })),
  ];
  if (query) {
    options.push({
      id: `${baseId}-all`,
      href: `/search?q=${encodeURIComponent(query)}`,
      kind: "all",
      label: `See all results for “${query}”`,
    });
  }
  return options;
}

function OptionRow({
  option,
  active,
  onSelect,
  onActivate,
  children,
}: {
  option: Option;
  active: boolean;
  onSelect: (href: string) => void;
  onActivate: () => void;
  children: ReactNode;
}) {
  return (
    <li
      id={option.id}
      role="option"
      aria-selected={active}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onSelect(option.href)}
      onMouseMove={onActivate}
      className="cursor-pointer rounded-[3px] px-3 py-2 aria-selected:bg-paper-deep"
    >
      {children}
    </li>
  );
}

/**
 * Header search: a modal <dialog> holding an ARIA 1.2 combobox. Native dialog
 * gives the focus trap, Escape and focus return; the combobox adds arrow-key
 * navigation over predictive results from /api/predictive-search.
 */
export function SearchDialog() {
  const router = useRouter();
  const baseId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<PredictiveResult>(EMPTY);
  const [resultQuery, setResultQuery] = useState("");
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);

  const trimmed = query.trim();
  const options = trimmed.length >= 2 ? toOptions(trimmed, resultQuery === trimmed ? result : EMPTY, baseId) : [];
  const listboxId = `${baseId}-listbox`;
  const expanded = options.length > 0;

  const open = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const close = useCallback(() => dialogRef.current?.close(), []);

  // "/" opens search from anywhere that isn't a text field.
  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      event.preventDefault();
      open();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Debounced, abortable fetch of predictive results.
  useEffect(() => {
    if (trimmed.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/predictive-search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(String(res.status));
        setResult((await res.json()) as PredictiveResult);
        setResultQuery(trimmed);
        setActive(-1);
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setResult(EMPTY);
          setResultQuery(trimmed);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [trimmed]);

  function go(href: string) {
    close();
    router.push(href);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!options.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => (i + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => (i <= 0 ? options.length - 1 : i - 1));
    } else if (event.key === "Home" && active >= 0) {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End" && active >= 0) {
      event.preventDefault();
      setActive(options.length - 1);
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      const option = options[active];
      if (option) go(option.href);
    }
  }

  const status =
    trimmed.length < 2
      ? ""
      : loading && resultQuery !== trimmed
        ? "Searching…"
        : resultQuery === trimmed
          ? result.products.length
            ? `${result.products.length} ${result.products.length === 1 ? "piece" : "pieces"} found. Use the arrow keys to browse.`
            : `No pieces match “${trimmed}”.`
          : "";

  const productOptions = options.filter((o) => o.kind === "product");
  const roomOptions = options.filter((o) => o.kind === "room");
  const allOption = options.find((o) => o.kind === "all");
  const indexOf = (option: Option) => options.indexOf(option);

  return (
    <>
      <button
        type="button"
        onClick={open}
        className={iconButton}
        aria-label="Search"
        aria-haspopup="dialog"
        aria-keyshortcuts="/"
      >
        <SearchIcon />
      </button>

      <dialog
        data-lenis-prevent
        ref={dialogRef}
        aria-label="Search the catalog"
        className="m-0 h-dvh max-h-none w-full max-w-none bg-paper p-0 sm:mx-auto sm:mt-[8vh] sm:h-auto sm:max-w-2xl sm:rounded-[4px] sm:shadow-[0_24px_60px_-20px_rgb(30_28_25/0.35)]"
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        data-testid="search-dialog"
      >
        <form
          role="search"
          action="/search"
          method="get"
          onSubmit={(event) => {
            event.preventDefault();
            if (trimmed) go(`/search?q=${encodeURIComponent(trimmed)}`);
          }}
          className="flex items-center gap-2 border-b border-stone py-2 pr-2 pl-4"
        >
          <SearchIcon className="shrink-0 text-ink-soft" />
          <label htmlFor={`${baseId}-input`} className="sr-only">
            Search furniture
          </label>
          <input
            ref={inputRef}
            id={`${baseId}-input`}
            name="q"
            type="search"
            role="combobox"
            aria-expanded={expanded}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? options[active]?.id : undefined}
            autoComplete="off"
            enterKeyHint="search"
            placeholder="Search tables, linen, walnut…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(-1);
            }}
            onKeyDown={onKeyDown}
            className="h-12 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-ink-soft"
          />
          <button type="button" onClick={close} className={iconButton} aria-label="Close search">
            <CloseIcon />
          </button>
        </form>

        <p className="sr-only" role="status" aria-live="polite">
          {status}
        </p>

        <div className="max-h-[calc(100dvh-4.25rem)] overflow-y-auto overscroll-contain p-2 sm:max-h-[65vh]">
          <ul id={listboxId} role="listbox" aria-label="Suggestions" className="flex flex-col">
            {productOptions.map((option) => {
              const product = result.products[indexOf(option)];
              return (
                <OptionRow
                  key={option.id}
                  option={option}
                  active={indexOf(option) === active}
                  onSelect={go}
                  onActivate={() => setActive(indexOf(option))}
                >
                  <span className="flex items-center gap-3">
                    <span className="relative block h-16 w-12 shrink-0 overflow-hidden bg-paper-deep">
                      {product?.image ? (
                        <Image src={product.image.url} alt="" fill sizes="48px" className="object-cover" />
                      ) : null}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[0.9375rem]">{option.label}</span>
                      {product ? (
                        <span className="text-sm text-ink-soft tabular">{formatMoney(product.price)}</span>
                      ) : null}
                    </span>
                  </span>
                </OptionRow>
              );
            })}
            {roomOptions.map((option) => (
              <OptionRow
                key={option.id}
                option={option}
                active={indexOf(option) === active}
                onSelect={go}
                onActivate={() => setActive(indexOf(option))}
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-[0.9375rem]">{option.label}</span>
                  <span className="text-sm smallcaps text-ink-soft">room</span>
                </span>
              </OptionRow>
            ))}
            {allOption ? (
              <OptionRow
                option={allOption}
                active={indexOf(allOption) === active}
                onSelect={go}
                onActivate={() => setActive(indexOf(allOption))}
              >
                <span className="text-[0.9375rem] text-walnut-deep">{allOption.label}</span>
              </OptionRow>
            ) : null}
          </ul>
          {trimmed.length < 2 ? (
            <p className="px-3 py-4 text-sm text-ink-soft">
              Type two or more letters. Press Enter to see every result.
            </p>
          ) : resultQuery === trimmed && result.products.length === 0 && result.collections.length === 0 ? (
            <p className="px-3 py-4 text-sm text-ink-soft">
              Nothing matches &ldquo;{trimmed}&rdquo; yet. Try a material like oak or linen.
            </p>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
