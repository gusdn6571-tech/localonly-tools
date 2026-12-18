import type { Metadata } from "next";
import type { ReactNode } from "react";
import { TextLink } from "@/components/TextLink";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

const description = `What ${SITE_NAME} does and doesn't do with your files and data. Short version: files are processed in your browser and are never uploaded.`;

export const metadata: Metadata = {
  title: "Privacy",
  description,
  alternates: { canonical: "/privacy" },
};

const LAST_UPDATED = "December 18, 2026";

const SECTIONS: { heading: string; body: ReactNode[] }[] = [
  {
    heading: "Your files",
    body: [
      "Every tool on this site reads the files you choose with JavaScript in your own browser and produces the result on your device. Files, their contents and their names are not sent to us or to anyone else. There is no upload endpoint and no file storage behind this site.",
      "Results exist only in your browser's memory until you download them. Closing or reloading the tab discards them.",
    ],
  },
  {
    heading: "What is stored on your device",
    body: [
      "One setting: your light or dark theme choice, saved in your browser's local storage. It never leaves your device. We set no cookies of our own. Cookies set by the ad provider are covered under Advertising below.",
    ],
  },
  {
    heading: "Accounts and tracking",
    body: ["There are no accounts, and the site does not run its own analytics or fingerprinting scripts."],
  },
  {
    heading: "Hosting",
    body: [
      "The pages are static files delivered by a hosting provider. Like any web server, the provider handles standard request data such as your IP address and browser type in order to deliver the pages and protect the service.",
    ],
  },
  {
    heading: "Advertising",
    body: [
      "Some pages may show ads from Google AdSense to cover running costs. Ad scripts run separately from the tools. They do not receive the files you open here.",
      <>
        When ads are shown, third-party vendors, including Google, use cookies and similar technologies to serve and
        measure them. These cookies let Google and its partners choose ads based on your earlier visits to this site
        and to other websites.{" "}
        <TextLink href="https://policies.google.com/technologies/partner-sites">
          How Google uses information from sites that use its services
        </TextLink>{" "}
        explains what is collected and how it is used.
      </>,
      <>
        You can turn off personalized ads from Google in{" "}
        <TextLink href="https://adssettings.google.com/">Google Ads Settings</TextLink>. To opt out of personalized
        ads from other participating vendors, use the choices page at{" "}
        <TextLink href="https://www.aboutads.info/choices/">aboutads.info</TextLink>.
      </>,
    ],
  },
  ...(CONTACT_EMAIL
    ? [
        {
          heading: "Questions",
          body: [
            <>
              Questions about this page can be sent to{" "}
              <TextLink href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</TextLink>.
            </>,
          ],
        },
      ]
    : []),
];

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <h1 className="text-4xl font-bold sm:text-5xl">Privacy</h1>
      <p className="mt-4 text-lg text-muted">
        The short version: your files are processed in your browser and are never uploaded.
      </p>
      <p className="mt-2 text-sm text-muted">Last updated {LAST_UPDATED}</p>
      {SECTIONS.map((section) => (
        <section key={section.heading} className="prose-block mt-10">
          <h2 className="mb-3 text-2xl font-bold">{section.heading}</h2>
          {section.body.map((paragraph, index) => (
            <p key={index} className="max-w-[68ch]">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}
