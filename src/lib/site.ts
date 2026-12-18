export const SITE_NAME = "LocalOnly Tools";

/** Public origin, without a trailing slash. Used for canonical URLs, the sitemap and robots.txt. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://localonly-tools.pages.dev").replace(/\/+$/, "");

export const SITE_DESCRIPTION =
  "Free file tools that run entirely in your browser: remove EXIF data, convert images, merge and split PDFs, redact screenshots and convert JSON, CSV and YAML. Nothing is uploaded.";

/**
 * Preview picture for links shared in chats and on social sites (`public/og.png`).
 * Redraw it with `node scripts/make-share-image.mjs` if the name or tagline changes.
 */
export const SHARE_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: `${SITE_NAME}: file tools that run in your browser, with nothing uploaded`,
};

/**
 * Google Search Console ownership token: the `content` of the google-site-verification meta tag.
 * Not a secret (it is rendered into every page), but removing it un-verifies the property.
 */
export const GOOGLE_SITE_VERIFICATION =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "Sj92BKMCQ46G2JwGClQY7Dph5eHdeXRmwKf-Ui6b-Jc";

/** Shown on every tool. */
export const BADGE_TEXT = "Processed locally in your browser — 0 bytes uploaded";

/** AdSense publisher ID, for example "ca-pub-1234567890123456". Ads stay off while this is empty. */
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "";

/** Ad unit IDs created in the AdSense dashboard, one per placement. */
export const AD_UNITS = {
  belowTool: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BELOW_TOOL || "",
  pageEnd: process.env.NEXT_PUBLIC_ADSENSE_SLOT_PAGE_END || "",
} as const;

export type AdPlacement = keyof typeof AD_UNITS;

/** Optional donation link (Ko-fi, GitHub Sponsors…) shown in the footer. */
export const SUPPORT_URL = process.env.NEXT_PUBLIC_SUPPORT_URL || "";

/** Public contact address. The contact lines on /about and /privacy stay hidden while this is empty. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";

/** Where the source code of this deployment is published. A modified copy must point this at its own source (AGPL-3.0, section 13). */
export const SOURCE_URL = process.env.NEXT_PUBLIC_SOURCE_URL || "https://github.com/gusdn6571-tech/localonly-tools";
