const path = require("node:path");
const { PHASE_DEVELOPMENT_SERVER } = require("next/constants");

/** @type {(phase: string) => import('next').NextConfig} */
const nextConfig = (phase) => ({
  output: "standalone",
  // `turbo.json` requires `admin#type-check` before `admin#build`; skip Next's
  // duplicate internal `tsc` pass when invoked through Turbo (including CI and
  // Docker builds), while keeping type-checking active for direct `next build`.
  typescript: { ignoreBuildErrors: Boolean(process.env.TURBO_HASH) },
  // Bun cannot resolve the hashed external module symlinks Turbopack writes to
  // `.next/dev/node_modules`, so bundle pages-router server dependencies in dev.
  bundlePagesRouterDependencies: phase === PHASE_DEVELOPMENT_SERVER,
  outputFileTracingRoot: path.join(__dirname, "../../"),
  reactStrictMode: true,
  transpilePackages: ["@repo/wrapper", "@repo/ui", "@repo/locales"],
  experimental: {
    agentUpgrade: "security",
    optimizePackageImports: ["@tabler/icons-react", "@repo/ui"],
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
