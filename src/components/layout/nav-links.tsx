"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

type NavLink = { href: string; label: string };

function List({
  links,
  className,
  pathname,
  compact,
}: {
  links: NavLink[];
  className: string;
  pathname: string | null;
  compact?: boolean;
}) {
  return (
    <ul className={className}>
      {links.map((link) => {
        const current = pathname === link.href;
        return (
          <li key={link.href} className="shrink-0">
            <Link
              href={link.href}
              aria-current={current ? "page" : undefined}
              className={`inline-flex h-10 items-center rounded-full ${compact ? "px-1.5 text-sm" : "px-3 text-[0.9375rem]"} text-ink-soft transition-colors duration-200 hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-walnut aria-[current=page]:underline-offset-[0.4em]`}
            >
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

type Props = { links: NavLink[]; className: string; compact?: boolean };

function ActiveList(props: Props) {
  return <List {...props} pathname={usePathname()} />;
}

/** usePathname suspends on routes whose params aren't known at build time; the fallback is the same list. */
export function NavLinks(props: Props) {
  return (
    <Suspense fallback={<List {...props} pathname={null} />}>
      <ActiveList {...props} />
    </Suspense>
  );
}
