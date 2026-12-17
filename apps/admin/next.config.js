const path = require("node:path");
const { PHASE_DEVELOPMENT_SERVER } = require("next/constants");

/** @type {(phase: string) => import('next').NextConfig} */
const nextConfig = (phase) => ({
  output: "standalone",
  // Bun cannot resolve the hashed external module symlinks Turbopack writes to
  // `.next/dev/node_modules`, so bundle pages-router server dependencies in dev.
  bundlePagesRouterDependencies: phase === PHASE_DEVELOPMENT_SERVER,
  outputFileTracingRoot: path.join(__dirname, "../../"),
  reactStrictMode: true,
  transpilePackages: ["@repo/wrapper", "@repo/ui", "@repo/locales"],
  experimental: {
    agentUpgrade: "security",
    optimizePackageImports: ["@tabler/icons-react"],
    turbopackFileSystemCacheForDev: true,
  },
  reactCompiler: false,
  async redirects() {
    return [
      {
        source: "/admin",
        destination: "https://admin.gamenode.app",
        permanent: true,
      },
    ];
  },
});

module.exports = nextConfig;
