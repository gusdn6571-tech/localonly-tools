import type { Metadata } from "next";
import Link from "next/link";
import { TextLink } from "@/components/TextLink";
import { CONTACT_EMAIL, SITE_NAME, SITE_URL, SOURCE_URL, SUPPORT_URL } from "@/lib/site";
import { TOOLS } from "@/lib/tools";

const description = `Why ${SITE_NAME} exists, how its tools work on your files without uploading them, and how the site is paid for.`;

export const metadata: Metadata = {
  title: "About",
  description,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <h1 className="text-4xl font-bold sm:text-5xl">About {SITE_NAME}</h1>
      <p className="mt-4 text-lg text-muted">
        File tools for people who can&rsquo;t, or would rather not, hand their files to someone else&rsquo;s server.
      </p>

      <section className="prose-block mt-10">
        <h2 className="mb-3 text-2xl font-bold">Why this site exists</h2>
        <p className="max-w-[68ch]">
          Most free online converters work the same way: you upload a file, a server processes it, and you download
          the result. That is a problem for anything you are not allowed to share, such as work documents, client
          photos, contracts or files covered by a confidentiality agreement.
        </p>
        <p className="max-w-[68ch]">
          {SITE_NAME} does the same everyday jobs without the upload. The page loads once, and from then on the work
          happens on your own device.
        </p>
      </section>

      <section className="prose-block mt-10">
        <h2 className="mb-3 text-2xl font-bold">How it works</h2>
        <p className="max-w-[68ch]">
          Each tool is a static web page. When you choose a file, your browser reads it, the JavaScript on the page
          does the work, and the result is offered back to you as a download. There is no server-side code, no upload
          endpoint, no account system and no file storage.
        </p>
        <p className="max-w-[68ch]">
          You don&rsquo;t have to take that on trust. Load any tool, disconnect from the internet and use it: it
          keeps working. <TextLink href="/#check-it-yourself">The one-minute offline check</TextLink> walks through
          it.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-2xl font-bold">The tools</h2>
        <ul className="border-t border-line">
          {TOOLS.map((tool) => (
            <li key={tool.slug} className="border-b border-line py-4">
              <Link
                href={`/${tool.slug}`}
                className="font-semibold text-primary underline underline-offset-2 hover:no-underline"
              >
                {tool.name}
              </Link>
              <p className="mt-1 max-w-[68ch] text-muted">{tool.summary}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="prose-block mt-10">
        <h2 className="mb-3 text-2xl font-bold">How it is paid for</h2>
        <p className="max-w-[68ch]">
          Every tool is free, with no sign-up and no paid tier. Hosting and development are paid for by ads shown on
          some pages. Ads are labelled and placed between sections, never over a tool. They load separately from the
          tools and do not receive the files you open. The <TextLink href="/privacy">privacy page</TextLink> covers
          what the ad provider does.
        </p>
        {SUPPORT_URL && (
          <p className="max-w-[68ch]">
            If the tools save you time, you can also <TextLink href={SUPPORT_URL}>support the project directly</TextLink>.
          </p>
        )}
      </section>

      <section className="prose-block mt-10">
        <h2 className="mb-3 text-2xl font-bold">Open-source software</h2>
        <p className="max-w-[68ch]">
          {SITE_NAME} is open source under the GNU Affero General Public License, version 3.{" "}
          <TextLink href={SOURCE_URL}>The code is on GitHub</TextLink>, so you can read what each tool does with a
          file, report a bug, or build and host your own copy.
        </p>
        <p className="max-w-[68ch]">
          HEIC photos are read by <TextLink href="https://github.com/strukturag/libheif">libheif</TextLink> and{" "}
          <TextLink href="https://github.com/strukturag/libde265">libde265</TextLink>, both released under the GNU
          Lesser General Public License, version 3. The site uses them unmodified, as packaged by the{" "}
          <TextLink href="https://github.com/catdad-experiments/libheif-js">libheif-js</TextLink> project, and loads
          them as a separate file that runs in your browser.{" "}
          <TextLink href={`${SITE_URL}/licenses/libheif.txt`}>Read the license</TextLink>.
        </p>
      </section>

      <section className="prose-block mt-10">
        <h2 className="mb-3 text-2xl font-bold">Who makes it</h2>
        <p className="max-w-[68ch]">
          {SITE_NAME} is built and maintained by an independent developer.
        </p>
        {CONTACT_EMAIL && (
          <p className="max-w-[68ch]">
            Bug reports, questions and requests for new tools are welcome at{" "}
            <TextLink href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</TextLink>.
          </p>
        )}
      </section>
    </article>
  );
}
