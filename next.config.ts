import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 静态导出到 out/，发布在 GitHub Pages（gh-pages 分支，basePath /zenso），无后端
  output: "export",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  devIndicators: false,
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
