// Tells the IndexNow search engines (Bing, Yandex, Naver, Seznam and others) which pages to fetch.
// Run by hand after a deploy that adds or changes pages: node scripts/indexnow.mjs
// Google does not take part in IndexNow: it reads sitemap.xml, submitted in Search Console.
//
// The key is not a secret. It is the name and content of a text file in public/, and the search
// engines fetch that file from the live site to confirm that whoever sent the list owns the site.
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://localonly-tools.pages.dev").replace(/\/+$/, "");
const publicDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public");

const keyFile = readdirSync(publicDir).find((name) => /^[0-9a-f]{32}\.txt$/.test(name));
if (!keyFile) throw new Error("No IndexNow key file (32 hex characters + .txt) in public/.");
const key = keyFile.replace(/\.txt$/, "");
const keyLocation = `${site}/${keyFile}`;

const liveKey = await fetch(keyLocation).then((response) => (response.ok ? response.text() : ""));
if (liveKey.trim() !== key) throw new Error(`${keyLocation} is not live yet. Deploy first, then run this again.`);

const sitemap = await fetch(`${site}/sitemap.xml`).then((response) => response.text());
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
if (urlList.length === 0) throw new Error(`${site}/sitemap.xml lists no pages.`);

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(site).host, key, keyLocation, urlList }),
});

// 200: accepted. 202: accepted, key check still pending. Anything else: rejected.
console.log(`IndexNow answered ${response.status} ${response.statusText} for ${urlList.length} pages`);
for (const url of urlList) console.log(`  ${url}`);
if (response.status !== 200 && response.status !== 202) {
  console.error(await response.text());
  process.exitCode = 1;
}
