import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { JsonLd } from "@/components/JsonLd";
import { LocalBadge } from "@/components/LocalBadge";
import { TextLink } from "@/components/TextLink";
import { SHARE_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_URL, SOURCE_URL } from "@/lib/site";
import { TASKS } from "@/lib/tasks";
import { TOOLS } from "@/lib/tools";

const title = `${SITE_NAME}: Private File Tools That Run in Your Browser`;

export const metadata: Metadata = {
  title: { absolute: title },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    url: "/",
    title,
    description: SITE_DESCRIPTION,
    images: [SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image", title, description: SITE_DESCRIPTION, images: [SHARE_IMAGE.url] },
};

const CHECKS = [
  {
    title: "Open any tool and let the page finish loading.",
    detail: "Everything the tool needs arrives with the page itself.",
  },
  {
    title: "Turn off Wi-Fi, or switch your browser's developer tools to Offline.",
    detail: "From here on, your device can't send anything anywhere.",
  },
  {
    title: "Use the tool as normal.",
    detail: "It still converts, merges and exports, because the work never needed a server.",
  },
];

const FAQ = [
  {
    question: "How can a website work on my files without uploading them?",
    answer:
      "Modern browsers can read a file you pick, change it with JavaScript and hand the result back as a download, all inside the tab. These tools are built only from those browser features. The site has no upload endpoint at all.",
  },
  {
    question: "Can I use these tools at work?",
    answer:
      "They were built for that case. Because files stay on your computer, using a tool here is closer to running a small program than to sending a document to an outside service. If your company has a policy on browser tools, the offline check above is an easy way to show how these behave.",
  },
  {
    question: "Does it cost anything, or need an account?",
    answer: "No. Every tool is free to use, with no sign-up and no file limits other than your device's memory.",
  },
  {
    question: "Which browsers are supported?",
    answer:
      "Current versions of Chrome, Edge, Firefox and Safari on desktop and mobile. Saving as WebP depends on the browser: Chrome, Edge and Firefox can, and the converter tells you if yours can't.",
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
      <section className="pb-12 pt-12 sm:pt-20">
        <h1 className="max-w-4xl text-5xl font-extrabold sm:text-7xl">Your files stay on this device.</h1>
        <p className="mt-6 max-w-2xl text-lg text-muted sm:text-xl">
          Five everyday file tools that do their work inside your browser tab. Nothing is sent to a
          server, so they are safe for work documents, client photos and anything under NDA.
        </p>
        <LocalBadge className="mt-6" />
      </section>

      <section aria-labelledby="tools">
        <h2 id="tools" className="sr-only">
          All tools
        </h2>
        <ul className="border-t-2 border-ink">
          {TOOLS.map((tool) => (
            <li key={tool.slug} className="border-b border-line">
              <Link
                href={`/${tool.slug}`}
                className="group grid gap-x-8 gap-y-1 py-6 transition-colors hover:bg-surface sm:grid-cols-[minmax(0,18rem)_1fr_auto] sm:items-baseline sm:px-3"
              >
                <span className="font-display text-2xl font-bold tracking-tight group-hover:text-primary sm:text-[1.7rem]">
                  {tool.name}
                </span>
                <span className="text-muted">{tool.summary}</span>
                <span className="text-sm font-medium text-muted sm:text-right">{tool.formats}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <nav aria-labelledby="tasks" className="mt-10 sm:px-3">
        <h2 id="tasks" className="text-sm font-semibold">
          Or go straight to a job
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {TASKS.map((task) => (
            <li key={task.slug}>
              <Link
                href={`/${task.slug}`}
                title={task.summary}
                className="block rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-medium hover:border-ink"
              >
                {task.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <AdSlot placement="belowTool" className="mt-14" />

      <section aria-labelledby="check-it-yourself" className="mt-20 grid gap-x-12 gap-y-8 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 id="check-it-yourself" className="scroll-mt-8 text-3xl font-bold sm:text-4xl">
            Don&rsquo;t take our word for it
          </h2>
          <p className="mt-4 max-w-md text-muted">
            &ldquo;No upload&rdquo; is easy to claim and easy to test. It takes about a minute.
          </p>
          <p className="mt-3 max-w-md text-muted">
            Prefer to read the code? <TextLink href={SOURCE_URL}>The source is public</TextLink>.
          </p>
        </div>
        <ol className="envelope rounded-2xl border border-line p-3 sm:p-5">
          {CHECKS.map((check, index) => (
            <li
              key={check.title}
              className="flex gap-4 border-line bg-surface px-4 py-4 first:rounded-t-lg last:rounded-b-lg [&:not(:first-child)]:border-t sm:px-5"
            >
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-paper">
                {index + 1}
              </span>
              <span>
                <span className="block font-semibold">{check.title}</span>
                <span className="mt-0.5 block text-sm text-muted">{check.detail}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="faq" className="mt-20 max-w-3xl">
        <h2 id="faq" className="text-3xl font-bold sm:text-4xl">
          Questions and answers
        </h2>
        <dl className="mt-6 border-t border-line">
          {FAQ.map((item) => (
            <div key={item.question} className="border-b border-line py-5">
              <dt className="font-semibold">{item.question}</dt>
              <dd className="mt-2 text-muted">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <JsonLd
        data={[
          { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL, description: SITE_DESCRIPTION },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQ.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: { "@type": "Answer", text: item.answer },
            })),
          },
        ]}
      />
    </div>
  );
}
