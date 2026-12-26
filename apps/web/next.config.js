import path from "node:path";
import { fileURLToPath } from "node:url";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {(phase: string) => import('next').NextConfig} */
const nextConfig = (phase) => ({
  output: "standalone",
  // `turbo.json` requires `web#type-check` before `web#build`; skip Next's
  // duplicate internal `tsc` pass when invoked through Turbo (including CI and
  // Docker builds), while keeping type-checking active for direct `next build`.
  typescript: { ignoreBuildErrors: Boolean(process.env.TURBO_HASH) },
  // Bun cannot resolve the hashed external module symlinks Turbopack writes to
  // `.next/dev/node_modules`, so bundle pages-router server dependencies in dev.
  bundlePagesRouterDependencies: phase === PHASE_DEVELOPMENT_SERVER,
  outputFileTracingRoot: path.join(__dirname, "../../"),
  outputFileTracingIncludes: {
    "/*": [
      "../../node_modules/@reduxjs/toolkit/**/*",
      "../../node_modules/@standard-schema/**/*",
      "../../node_modules/immer/**/*",
      "../../node_modules/react-redux/**/*",
      "../../node_modules/redux/**/*",
      "../../node_modules/redux-thunk/**/*",
      "../../node_modules/reselect/**/*",
      "../../node_modules/use-sync-external-store/**/*",
      "../../node_modules/recharts/**/*",
    ],
  },
  reactStrictMode: true,
  // Nothing renders through `next/image`, and capture link previews come
  // pre-resized from the server (`previewImageUrl`). `unoptimized` turns
  // `/_next/image` into a 404 so it cannot be used to make the server fetch
  // and resize arbitrary uploads.
  images: { unoptimized: true },
  i18n: {
    locales: ["en", "pt-BR"],
    defaultLocale: "en",
  },
  transpilePackages: [
    "@repo/wrapper",
    "@repo/ui",
    "@repo/analytics",
    "@repo/locales",
  ],
  experimental: {
    agentUpgrade: "security",
    // Without it the router scrolls to the top on Back/Forward too. Full page
    // loads (reload, back from another site) are in `util/documentScrollScript.ts`.
    scrollRestoration: true,
    // Barrel packages: only the modules a route imports end up in its chunks.
    // `@repo/ui` is transpiled from source, so this is what keeps its huge
    // barrel (Tiptap/ProseMirror, charts, dates) out of unrelated entries.
    // Note: `@mantine/core` must NOT be listed here — Turbopack splits its
    // `MantineContext` across SSR chunks when rewritten via optimizePackageImports.
    optimizePackageImports: ["@tabler/icons-react", "@repo/ui"],
    turbopackFileSystemCacheForDev: true,
    // Run the React Compiler natively in Rust inside Turbopack instead of
    // spawning a pool of Node/Babel loader workers (cuts `next dev` RAM in half
    // and speeds up `next build`). Avoid TS `import x = Dto.x` aliases, which
    // the Rust compiler drops.
    turbopackRustReactCompiler: true,
    // Lazy theme packs own their CSS. Turbopack's default ("loose") chunking
    // merges those CSS Modules into the initial route CSS even though the JS
    // stays lazy; the graph strategy keeps route-irrelevant CSS in its async
    // chunk while its default requestCost merges tiny per-module CSS files so
    // mobile routes don't pay 15+ render-blocking stylesheet requests.
    cssChunking: "graph",
  },
  reactCompiler: true,
  /**
   * `public/` files are content-addressed by deploy (fonts and images are
   * replaced, not mutated in place), so clients can keep them for a long time.
   */
  async headers() {
    return [
      {
        source: "/font/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/img/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
  redirects() {
    return [
      {
        source: "/admin",
        // Staging has no admin app: NEXT_PUBLIC_ADMIN_URL keeps its /admin link from reaching production.
        destination:
          process.env.NEXT_PUBLIC_ADMIN_URL ?? "https://admin.gamenode.app",
        permanent: true,
      },
      {
        // Wrapped used to live at /recap, which is now the yearly Recap.
        source: "/recap",
        destination: "/wrapped",
        permanent: true,
      },
      {
        source: "/search",
        destination: "/home",
        permanent: true,
      },
    ];
  },
});

export default nextConfig;
