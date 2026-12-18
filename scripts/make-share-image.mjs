// Draws public/og.png, the 1200 x 630 preview picture for links shared in chats and on social sites.
// Run by hand when the name or tagline changes: node scripts/make-share-image.mjs
// It is not part of the build. `sharp` is already installed as a dependency of Next.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "og.png");

// Colors are the light theme's from src/app/globals.css.
const paper = "#f4f5f9";
const surface = "#ffffff";
const ink = "#141a2e";
const muted = "#55607a";
const line = "#d6dbe8";
const seal = "#0a7559";

const font = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const tools = ["EXIF remover", "Image converter", "PDF merge & split", "Screenshot redactor", "JSON · CSV · YAML"];

// Pills are laid out left to right from a rough width per character.
let x = 80;
const pills = tools
  .map((label) => {
    const width = Math.round(label.length * 10.4 + 34);
    const pill = `
      <rect x="${x}" y="470" width="${width}" height="46" rx="23" fill="${surface}" stroke="${line}" stroke-width="2"/>
      <text x="${x + width / 2}" y="500" text-anchor="middle" font-family="${font}" font-size="20" font-weight="600" fill="${ink}">${label.replace("&", "&amp;")}</text>`;
    x += width + 10;
    return pill;
  })
  .join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${paper}"/>
  <rect x="0" y="0" width="1200" height="14" fill="${ink}"/>
  <text x="80" y="118" font-family="${font}" font-size="34" font-weight="700" fill="${ink}">LocalOnly Tools</text>
  <text font-family="${font}" font-size="92" font-weight="800" fill="${ink}" letter-spacing="-2.5">
    <tspan x="76" y="262">Your files stay</tspan>
    <tspan x="76" y="362">on this device.</tspan>
  </text>
  <circle cx="94" cy="417" r="10" fill="${seal}"/>
  <text x="118" y="427" font-family="${font}" font-size="30" font-weight="600" fill="${seal}">Processed in your browser. 0 bytes uploaded.</text>
  ${pills}
  <text x="80" y="582" font-family="${font}" font-size="26" fill="${muted}">Free file tools with no upload step, no account and no file limits.</text>
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toFile(out);
const meta = await sharp(out).metadata();
console.log(`wrote ${out}: ${meta.width} x ${meta.height}`);
