import Link from "next/link";
import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/site";
import { TOOLS, type Tool } from "@/lib/tools";
import { AdSlot } from "./AdSlot";
import { JsonLd } from "./JsonLd";
import { LocalBadge } from "./LocalBadge";

/** Shared frame for every tool route: heading, badge, the tool itself, how-to, FAQ and links. */
export function ToolPage({ tool, children }: { tool: Tool; children: ReactNode }) {
  const others = TOOLS.filter((other) => other.slug !== tool.slug);

  return (
    <article className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <header className="max-w-3xl">
        <h1 className="text-4xl font-bold sm:text-5xl">{tool.h1}</h1>
        <p className="mt-4 text-lg text-muted">{tool.intro}</p>
        <LocalBadge className="mt-5" />
      </header>

      <div className="mt-8">{children}</div>

      <AdSlot placement="belowTool" className="mt-12" />

      <div className="mt-16 grid gap-x-12 gap-y-14 lg:grid-cols-[1fr_1.7fr]">
        <section aria-labelledby="how-it-works">
          <h2 id="how-it-works" className="text-2xl font-bold">
            How it works
          </h2>
          <ol className="mt-5 space-y-4">
            {tool.steps.map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-paper">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="faq">
          <h2 id="faq" className="text-2xl font-bold">
            Questions and answers
          </h2>
          <div className="mt-5 border-t border-line">
            {tool.faq.map((item) => (
              <details key={item.question} className="group border-b border-line">
                <summary className="flex items-baseline justify-between gap-4 py-4 font-semibold marker:content-none [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="max-w-[68ch] pb-5 text-muted">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>

      <section aria-labelledby="more-tools" className="mt-16">
        <h2 id="more-tools" className="text-2xl font-bold">
          Other tools that keep files on your device
        </h2>
        <ul className="mt-5 grid gap-x-10 border-t border-line sm:grid-cols-2">
          {others.map((other) => (
            <li key={other.slug} className="border-b border-line">
              <Link href={`/${other.slug}`} className="group block py-4">
                <span className="font-semibold group-hover:underline">{other.name}</span>
                <span className="mt-1 block text-sm text-muted">{other.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <AdSlot placement="pageEnd" className="mt-14" />

      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: tool.name,
            url: `${SITE_URL}/${tool.slug}`,
            description: tool.metaDescription,
            applicationCategory: tool.category,
            operatingSystem: "Any",
            browserRequirements: "Requires JavaScript and a current browser",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: tool.faq.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: { "@type": "Answer", text: item.answer },
            })),
          },
        ]}
      />
    </article>
  );
}
