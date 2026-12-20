/** Loading states that match the real layouts, so content replaces them without shifting. */

const block = "bg-ink/[0.06] motion-safe:animate-pulse";

export function GridSkeleton({ count = 6, columns = "lg:grid-cols-3" }: { count?: number; columns?: string }) {
  return (
    <ul className={`grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:gap-y-14 ${columns}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <div className={`aspect-[3/4] ${block}`} />
          <div className={`mt-3.5 h-3 w-1/3 ${block}`} />
          <div className={`mt-2 h-4 w-4/5 ${block}`} />
          <div className={`mt-2 h-4 w-1/4 ${block}`} />
        </li>
      ))}
    </ul>
  );
}

export function ProductSkeleton() {
  return (
    <div className="shell pt-6 md:pt-8" aria-busy="true">
      <span className="sr-only">Loading product</span>
      <div className={`h-4 w-48 ${block}`} />
      <div className="mt-6 grid gap-10 lg:grid-cols-12 lg:gap-x-14">
        <div className="flex flex-col gap-4 lg:col-span-7 lg:flex-row-reverse">
          <div className={`aspect-[4/5] flex-1 ${block}`} />
          <div className="flex gap-3 lg:w-20 lg:flex-col">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`aspect-[3/4] w-[4.5rem] lg:w-full ${block}`} />
            ))}
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className={`h-4 w-32 ${block}`} />
          <div className={`mt-3 h-12 w-4/5 ${block}`} />
          <div className={`mt-5 h-6 w-24 ${block}`} />
          <div className={`mt-8 h-11 w-full ${block}`} />
          <div className={`mt-7 h-12 w-full ${block}`} />
        </div>
      </div>
    </div>
  );
}

export function ListingSkeleton({ title = true }: { title?: boolean }) {
  return (
    <div className={title ? "shell pt-8 md:pt-12" : undefined} aria-busy="true">
      <span className="sr-only">Loading pieces</span>
      {title ? (
        <>
          <div className={`h-4 w-40 ${block}`} />
          <div className={`mt-5 h-14 w-64 ${block}`} />
          <div className={`mt-4 h-4 w-full max-w-md ${block}`} />
        </>
      ) : null}
      <div className={`mt-8 h-16 border-y border-stone md:mt-10`} />
      <div className="mt-8 grid gap-12 lg:grid-cols-[14rem_1fr] xl:grid-cols-[15rem_1fr]">
        <div className={`hidden h-96 lg:block ${block}`} />
        <GridSkeleton />
      </div>
    </div>
  );
}
