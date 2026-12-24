import type { NextConfig } from "next";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  outputFileTracingRoot: projectRoot,
  serverExternalPackages: ["@apple/app-store-server-library"],
  // Vercel에는 고양이 저장소가 없어 Cloudflare의 행성으로 보낸다. 저장소를 연결해 백업으로 쓸 때 지운다.
  redirects: async () => (process.env.VERCEL ? [
    { source: "/planet/:path*", destination: "https://cat-planet.sun-park20-10c.workers.dev/planet/:path*", permanent: false },
  ] : []),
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
