import Link from "next/link";
import type { ReactNode } from "react";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { TASKS, type Task } from "@/lib/tasks";
import { TOOLS, type Tool } from "@/lib/tools";
import { AdSlot } from "./AdSlot";
import { JsonLd } from "./JsonLd";
import { LocalBadge } from "./LocalBadge";

type LinkItem = { slug: string; name: string; summary: string };

function LinkList({ id, title, items }: { id: string; title: string; items: LinkItem[] }) {
  return (
    <section aria-labelledby={id} className="mt-16">
      <h2 id={id} className="text-2xl font-bold">
        {title}
      </h2>
      <ul className="mt-5 grid gap-x-10 border-t border-line sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.slug} className="border-b border-line">
            <Link href={`/${item.slug}`} className="group block py-4">
              <span className="font-semibold group-hover:underline">{item.name}</span>
              <span className="mt-1 block text-sm text-muted">{item.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Shared frame for every tool route: heading, badge, the tool itself, how-to, FAQ and links.
 * A task page (`tasks.ts`) passes `task` as well: the tool is the same, the words are the task's.
 */
export function ToolPage({ tool, task, children }: { tool: Tool; task?: Task; children: ReactNode }) {
  const page = task ?? tool;
  const others = TOOLS.filter((other) => other.slug !== tool.slug);
  // On a task page the full tool comes first: it has the settings this page chose for you.
  const sameTool: LinkItem[] = [
    ...(task ? [tool] : []),
    ...TASKS.filter((other) => other.tool === tool.slug && other.slug !== task?.slug),
  ];

  return (
    <article className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <header className="max-w-3xl">
        <h1 className="text-4xl font-bold sm:text-5xl">{page.h1}</h1>
        <p className="mt-4 text-lg text-muted">{page.intro}</p>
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
            {page.steps.map((step, index) => (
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
            {page.faq.map((item) => (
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

      {sameTool.length > 0 && (
        <LinkList id="same-tool" title={task ? "More you can do with this tool" : "Common jobs for this tool"} items={sameTool} />
      )}

      <LinkList id="more-tools" title="Other tools that keep files on your device" items={others} />

      <AdSlot placement="pageEnd" className="mt-14" />

      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: page.name,
            url: `${SITE_URL}/${page.slug}`,
            description: page.metaDescription,
            applicationCategory: tool.category,
            operatingSystem: "Any",
            browserRequirements: "Requires JavaScript and a current browser",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: page.faq.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: { "@type": "Answer", text: item.answer },
            })),
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { name: SITE_NAME, path: "" },
              { name: tool.name, path: `/${tool.slug}` },
              ...(task ? [{ name: task.name, path: `/${task.slug}` }] : []),
            ].map((crumb, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: crumb.name,
              item: `${SITE_URL}${crumb.path || "/"}`,
            })),
          },
        ]}
      />
    </article>
  );
}
