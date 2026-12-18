# LocalOnly Tools

Privacy-first file utilities that run entirely in the browser. There is no backend: `next build`
writes a static site to `out/`, and every tool processes files on the visitor's device.

Live site: https://localonly-tools.pages.dev

To check the no-upload claim, open any tool, let the page finish loading, switch your browser's
developer tools to Offline, and use the tool: it keeps working, because there is no server to send
a file to.

| Route | Tool |
| --- | --- |
| `/exif-remover` | Lists the EXIF, GPS, XMP and other hidden data in JPG, PNG and WebP images, then writes clean copies and re-scans them to confirm nothing is left |
| `/image-converter` | Batch convert and compress to WebP, PNG or JPG with a quality slider, optional resize and ZIP download. Reads HEIC/HEIF too (`libheif-js`, WebAssembly in a worker) |
| `/pdf-merge-split` | Merge and reorder PDFs, or extract, reorder and split pages (`pdf-lib`) |
| `/screenshot-redact` | Canvas editor: black, blur or pixelate boxes over a screenshot, export or copy a PNG |
| `/json-csv-converter` | JSON, CSV and YAML converter, formatter and validator with copy and download |

Eight task pages open one of these tools with the settings for a single job already chosen, each
with its own steps and answers: `/heic-to-jpg`, `/webp-to-jpg`, `/compress-images`, `/merge-pdf`,
`/split-pdf`, `/json-to-csv`, `/csv-to-json` and `/yaml-to-json`. They are defined in
`src/lib/tasks.ts`.

Every tool page has its own H1, meta title and description, canonical URL, FAQ with
structured data, and the badge "Processed locally in your browser — 0 bytes uploaded".

## Commands

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests for the parsers and pixel routines (Node's built-in runner)
npm run build      # static export to out/
npm run preview    # serve out/ at http://localhost:4173 with clean URLs, like Cloudflare Pages
```

Requires Node 22.18 or newer (the tests import `.ts` files directly).

## Configuration

All settings are optional build-time variables. Copy `.env.example` to `.env.local`, or set
them in your host's build settings.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public origin for canonical URLs, `sitemap.xml` and `robots.txt` |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Search Console ownership token for the `google-site-verification` meta tag. Defaults to the one in `src/lib/site.ts` |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | AdSense publisher ID (`ca-pub-…`). Loads the AdSense script and fills `/ads.txt` |
| `NEXT_PUBLIC_ADSENSE_SLOT_BELOW_TOOL` | Ad unit ID for the slot under each tool |
| `NEXT_PUBLIC_ADSENSE_SLOT_PAGE_END` | Ad unit ID for the slot at the end of each tool page |
| `NEXT_PUBLIC_SUPPORT_URL` | Donation link shown in the footer |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Public contact address shown on `/about` and `/privacy` |
| `NEXT_PUBLIC_SOURCE_URL` | Link to the source code, shown in the footer and on `/about`. Defaults to this repository; point it at your own if you run a modified copy |

Until the AdSense variables are set, `AdSlot` renders nothing in production and a dashed
placeholder in development, so the reserved positions are visible while you work.

## Deploying to Cloudflare Pages

The site deploys through the Pages Git integration: Cloudflare builds every push itself. In the
Cloudflare dashboard go to Workers & Pages, create an application, continue to Pages, choose
"Import an existing Git repository" and use these settings:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | `npm test && npm run build` |
| Build output directory | `out` |
| Environment variable | `NEXT_PUBLIC_SITE_URL` = the public address, with no trailing slash |

- A failing test stops the build, so a broken commit never replaces the live site.
- Node.js is pinned by `.nvmrc`; Cloudflare reads it, so no `NODE_VERSION` variable is needed.
- `NEXT_PUBLIC_SITE_URL` is baked into canonical URLs, `sitemap.xml` and `robots.txt` at build
  time. Change it when the domain changes, then retry the deployment.
- Pushes to `main` go to production. Any other branch gets its own preview address.

`public/_headers` adds security headers and long-lived caching for hashed assets.

## Layout

```
src/app/            routes, metadata, sitemap.ts, robots.ts, ads.txt
src/components/     shared UI (ToolPage, Dropzone, AdSlot, LocalBadge) and tools/
src/lib/            framework-free logic with unit tests next to it
scripts/            preview server and a post-build fix for Windows exports
```

Adding a tool: add an entry to `src/lib/tools.ts` (copy, FAQ, metadata), a component in
`src/components/tools/`, and a `page.tsx` that wraps it in `ToolPage`. The landing page, nav,
footer and sitemap pick it up from the registry.

## License

Copyright (C) 2026 gusdn6571-tech

This program is free software: you can redistribute it and/or modify it under the terms of the
GNU Affero General Public License, version 3, as published by the Free Software Foundation. It is
distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See [LICENSE](LICENSE) for the
full text.

If you run a modified copy as a website, section 13 of the license requires you to offer its
source code to the people who use it.

Third-party code keeps its own license. The HEIC decoder, libheif with libde265 (through
`libheif-js`), is LGPL-3.0: its text is in [public/licenses/libheif.txt](public/licenses/libheif.txt).
