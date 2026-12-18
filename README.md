# LocalOnly Tools

Privacy-first file utilities that run entirely in the browser. There is no backend: `next build`
writes a static site to `out/`, and every tool processes files on the visitor's device.

| Route | Tool |
| --- | --- |
| `/exif-remover` | Lists the EXIF, GPS, XMP and other hidden data in JPG, PNG and WebP images, then writes clean copies and re-scans them to confirm nothing is left |
| `/image-converter` | Batch convert and compress to WebP, PNG or JPG with a quality slider, optional resize and ZIP download |
| `/pdf-merge-split` | Merge and reorder PDFs, or extract, reorder and split pages (`pdf-lib`) |
| `/screenshot-redact` | Canvas editor: black, blur or pixelate boxes over a screenshot, export or copy a PNG |
| `/json-csv-converter` | JSON, CSV and YAML converter, formatter and validator with copy and download |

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
| `NEXT_PUBLIC_ADSENSE_CLIENT` | AdSense publisher ID (`ca-pub-…`). Loads the AdSense script and fills `/ads.txt` |
| `NEXT_PUBLIC_ADSENSE_SLOT_BELOW_TOOL` | Ad unit ID for the slot under each tool |
| `NEXT_PUBLIC_ADSENSE_SLOT_PAGE_END` | Ad unit ID for the slot at the end of each tool page |
| `NEXT_PUBLIC_SUPPORT_URL` | Donation link shown in the footer |

Until the AdSense variables are set, `AdSlot` renders nothing in production and a dashed
placeholder in development, so the reserved positions are visible while you work.

## Deploying to Cloudflare Pages

- Build command: `npm run build`
- Output directory: `out`
- Set `NEXT_PUBLIC_SITE_URL` to the final domain before building, so canonical URLs and the
  sitemap point at it.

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
