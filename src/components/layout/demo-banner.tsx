import { REPO_URL } from "@/lib/site";

export function DemoBanner() {
  return (
    <div className="bg-ink text-paper" data-tone="dark">
      <div className="shell flex min-h-9 flex-wrap items-center justify-center gap-x-4 gap-y-0.5 py-1.5 text-center text-xs leading-snug sm:text-[0.8125rem]">
        <p>
          Portfolio demo
          <span className="hidden sm:inline"> · catalog from Shopify&rsquo;s mock.shop</span> · checkout is simulated
        </p>
        <a
          href={REPO_URL}
          className="underline decoration-paper/40 underline-offset-[0.25em] hover:decoration-paper"
          rel="noopener"
          aria-label="View the code on GitHub"
        >
          <span className="hidden sm:inline">View the code on GitHub</span>
          <span className="sm:hidden">Code</span>
        </a>
      </div>
    </div>
  );
}
