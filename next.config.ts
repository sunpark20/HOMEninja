import type { NextConfig } from "next";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  outputFileTracingRoot: projectRoot,
  serverExternalPackages: ["@electric-sql/pglite", "@apple/app-store-server-library"],
  // 행성은 public/planet의 정적 페이지다. 홈의 [locale] 라우트보다 먼저 찾게 한다.
  rewrites: async () => ({
    beforeFiles: [
      { source: "/planet", destination: "/planet/index.html" },
      { source: "/planet/admin", destination: "/planet/admin.html" },
    ],
    afterFiles: [],
    fallback: [],
  }),
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
