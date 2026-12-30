import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Route A: 静态导出到 out/，直接丢 Cloudflare Pages / Workers static assets，无后端
  output: "export",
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
