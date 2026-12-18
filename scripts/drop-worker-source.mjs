// Removes source files that the build copies into the export next to a web worker bundle.
//
// Turbopack bundles a worker from `new Worker(new URL("./x.worker.ts", import.meta.url))`, but the
// inner `new URL()` also counts as a reference to a static file, so the untouched source lands in
// `out/_next/static/media/x.worker.<hash>.ts`. Nothing loads that copy: the worker runs from the
// bundled chunks. Left in place it would publish raw source and give `tsc` a stray file to check.
import { readdir, rm } from "node:fs/promises";
import { join } from "node:path";

const mediaDir = join(process.argv[2] ?? "out", "_next", "static", "media");

try {
  let names;
  try {
    names = await readdir(mediaDir);
  } catch {
    names = [];
  }
  const sources = names.filter((name) => /\.worker\.[^.]+\.(ts|tsx|mts|js|mjs)$/.test(name));
  for (const name of sources) await rm(join(mediaDir, name));
  if (sources.length > 0) console.log(`drop-worker-source: removed ${sources.join(", ")}.`);
} catch (error) {
  console.error(`drop-worker-source: could not clean "${mediaDir}".`, error);
  process.exit(1);
}
