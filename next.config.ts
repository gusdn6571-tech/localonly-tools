import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: `next build` writes plain HTML/CSS/JS to `out/`.
  // Cache Components and Partial Prefetching are not supported with static exports.
  output: "export",
  turbopack: {
    // libheif's loader (used by the image converter's HEIC decoder) mentions these Node modules
    // in a branch that never runs in a browser. Point them at an empty file: `fs` has no browser
    // version at all, and the stand-in for `crypto` would add 330 KB to the decoder.
    resolveAlias: {
      fs: { browser: "./src/lib/empty.ts" },
      path: { browser: "./src/lib/empty.ts" },
      crypto: { browser: "./src/lib/empty.ts" },
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
