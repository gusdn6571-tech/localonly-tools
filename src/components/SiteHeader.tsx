import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { Mark } from "./icons";
import { NavLinks } from "./NavLinks";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold tracking-tight">
          <Mark />
          {SITE_NAME}
        </Link>
        <div className="ml-auto lg:order-3 lg:ml-0">
          <ThemeToggle />
        </div>
        {/* On small screens the tool links sit on their own row and scroll sideways. */}
        <nav aria-label="Tools" className="-mx-4 w-[calc(100%+2rem)] overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:order-2 lg:mx-0 lg:ml-auto lg:w-auto lg:overflow-visible lg:px-0 lg:pb-0">
          <NavLinks />
        </nav>
      </div>
    </header>
  );
}
