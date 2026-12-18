import type { Metadata } from "next";
import Link from "next/link";
import { TOOLS } from "@/lib/tools";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <h1 className="text-4xl font-bold sm:text-5xl">This page doesn&rsquo;t exist</h1>
      <p className="mt-4 text-lg text-muted">The address may be mistyped, or the page may have moved. Every tool is listed here:</p>
      <ul className="mt-8 border-t border-line">
        {TOOLS.map((tool) => (
          <li key={tool.slug} className="border-b border-line">
            <Link href={`/${tool.slug}`} className="block py-3 font-semibold hover:underline">
              {tool.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
