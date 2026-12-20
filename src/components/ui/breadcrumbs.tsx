import Link from "next/link";

export type Crumb = { href: string; label: string };

export function Breadcrumbs({ items, current }: { items: Crumb[]; current: string }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
        {items.map((item) => (
          <li key={item.href} className="flex items-center gap-2 after:text-stone after:content-['/']">
            <Link href={item.href} className="hover:text-ink">
              {item.label}
            </Link>
          </li>
        ))}
        <li aria-current="page" className="min-w-0 truncate text-ink">
          {current}
        </li>
      </ol>
    </nav>
  );
}
