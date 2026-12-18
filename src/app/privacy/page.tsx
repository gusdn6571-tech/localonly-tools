import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

const description = `What ${SITE_NAME} does and doesn't do with your files and data. Short version: files are processed in your browser and are never uploaded.`;

export const metadata: Metadata = {
  title: "Privacy",
  description,
  alternates: { canonical: "/privacy" },
};

const SECTIONS = [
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
      "One setting: your light or dark theme choice, saved in your browser's local storage. It never leaves your device. We set no cookies of our own.",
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
      "Some pages may show ads from Google AdSense to cover running costs. When ads are shown, Google and its partners may use cookies or similar technologies to serve and measure them, as described in Google's own privacy and advertising policies. You can manage ad personalization in your Google ad settings.",
      "Ad scripts run separately from the tools. They do not receive the files you open here.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <h1 className="text-4xl font-bold sm:text-5xl">Privacy</h1>
      <p className="mt-4 text-lg text-muted">
        The short version: your files are processed in your browser and are never uploaded.
      </p>
      {SECTIONS.map((section) => (
        <section key={section.heading} className="prose-block mt-10">
          <h2 className="mb-3 text-2xl font-bold">{section.heading}</h2>
          {section.body.map((paragraph) => (
            <p key={paragraph} className="max-w-[68ch]">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}
