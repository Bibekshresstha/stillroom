"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonPrimary, textLink } from "./styles";

/** Shared body for error.tsx boundaries. */
export function ErrorPanel({ error, retry, what }: { error: unknown; retry: () => void; what: string }) {
  const digest = typeof error === "object" && error && "digest" in error ? String(error.digest) : null;
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="shell py-16 md:py-24" role="alert">
      <h1 className="max-w-[20ch] font-display text-headline">{what} didn&rsquo;t load.</h1>
      <p className="mt-5 max-w-[50ch] text-ink-soft">
        The catalog service didn&rsquo;t answer in time. Your cart is safe. Try again, or come back in a moment.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
        <button type="button" onClick={() => retry()} className={buttonPrimary}>
          Try again
        </button>
        <Link href="/" className={textLink}>
          Go to the home page
        </Link>
      </div>
      {digest ? <p className="mt-10 text-xs text-ink-soft">Reference: {digest}</p> : null}
    </div>
  );
}
