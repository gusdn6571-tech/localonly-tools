import Link from "next/link";
import type { ReactNode } from "react";

const className = "font-medium text-primary underline underline-offset-2 hover:no-underline";

/** A link inside running text. Site paths use client-side navigation; anything else is a plain anchor. */
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}
