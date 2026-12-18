"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TOOLS } from "@/lib/tools";

export function NavLinks() {
  const pathname = usePathname().replace(/\/$/, "");

  return (
    <ul className="flex gap-1 whitespace-nowrap text-sm">
      {TOOLS.map((tool) => {
        const current = pathname === `/${tool.slug}`;
        return (
          <li key={tool.slug}>
            <Link
              href={`/${tool.slug}`}
              aria-current={current ? "page" : undefined}
              className={`block rounded-md px-2.5 py-1.5 font-medium ${
                current ? "bg-ink text-paper" : "text-muted hover:text-ink"
              }`}
            >
              {tool.navLabel}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
