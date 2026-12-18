import Link from "next/link";
import { SITE_NAME, SOURCE_URL, SUPPORT_URL } from "@/lib/site";
import { TASKS } from "@/lib/tasks";
import { TOOLS } from "@/lib/tools";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 text-sm sm:px-6 sm:grid-cols-2 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <p className="font-display text-base font-bold">{SITE_NAME}</p>
          <p className="mt-2 text-muted">
            File tools that work inside your browser tab. There is no upload step, no account and no
            server that sees your files.
          </p>
        </div>
        <nav aria-label="All tools">
          <p className="font-semibold">Tools</p>
          <ul className="mt-2 space-y-1.5 text-muted">
            {TOOLS.map((tool) => (
              <li key={tool.slug}>
                <Link href={`/${tool.slug}`} className="hover:text-ink hover:underline">
                  {tool.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Common jobs">
          <p className="font-semibold">Common jobs</p>
          <ul className="mt-2 space-y-1.5 text-muted">
            {TASKS.map((task) => (
              <li key={task.slug}>
                <Link href={`/${task.slug}`} className="hover:text-ink hover:underline">
                  {task.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="About this site">
          <p className="font-semibold">About</p>
          <ul className="mt-2 space-y-1.5 text-muted">
            <li>
              <Link href="/about" className="hover:text-ink hover:underline">
                About this site
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-ink hover:underline">
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/#check-it-yourself" className="hover:text-ink hover:underline">
                Check it yourself
              </Link>
            </li>
            <li>
              <a href={SOURCE_URL} rel="noopener noreferrer" className="hover:text-ink hover:underline">
                Source code
              </a>
            </li>
            {SUPPORT_URL && (
              <li>
                <a href={SUPPORT_URL} rel="noopener noreferrer" target="_blank" className="hover:text-ink hover:underline">
                  Support this project
                </a>
              </li>
            )}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
