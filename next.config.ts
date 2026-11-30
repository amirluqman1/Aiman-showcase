import type { NextConfig } from "next";

// GitHub Pages hos fail statik sahaja, dan website diletak di bawah /<nama-repo>.
// Workflow deploy set BASE_PATH=/Aiman-showcase. Masa dev lokal, biar kosong.
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
