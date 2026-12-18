// Workaround for a Windows-only problem in the Next.js 16.5 static export.
//
// For each route, Next.js writes small "segment" files that the client router prefetches,
// and the browser asks for them by a flat name:
//     out/exif-remover/__next.exif-remover.__PAGE__.txt
// On Windows the export builds that name from a path containing "\" but only replaces "/",
// so the file lands in a nested folder instead and the prefetch gets a 404:
//     out/exif-remover/__next.exif-remover/__PAGE__.txt
//
// This script moves such files to the flat name. On Linux and macOS (including CI and
// Cloudflare Pages builds) the export is already correct and nothing is moved.
import { readdir, rename, rm } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const outDir = process.argv[2] ?? "out";

async function listFiles(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await listFiles(path)));
    else files.push(path);
  }
  return files;
}

async function flatten(dir) {
  let moved = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === "_next") continue;
    const path = join(dir, entry.name);
    if (!entry.name.startsWith("__next.")) {
      moved += await flatten(path);
      continue;
    }
    for (const file of await listFiles(path)) {
      const flatName = `${entry.name}.${relative(path, file).split(sep).join(".")}`;
      await rename(file, join(dir, flatName));
      moved++;
    }
    await rm(path, { recursive: true });
  }
  return moved;
}

try {
  const moved = await flatten(outDir);
  if (moved > 0) console.log(`fix-export-segments: moved ${moved} segment file(s) to their flat names.`);
} catch (error) {
  console.error(`fix-export-segments: could not process "${outDir}".`, error);
  process.exit(1);
}
