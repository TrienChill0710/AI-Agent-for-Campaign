/** @type {import('next').NextConfig} */
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { PHASE_PRODUCTION_BUILD } from 'next/constants.js';
import { withSentryConfig } from '@sentry/nextjs/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMAGE_DOMAINS = process.env.NEXT_PUBLIC_IMAGE_DOMAINS;

const nextConfig = {
  serverExternalPackages: ['geo-tz'],
  experimental: {
    // React Compiler only matters for the production runtime; running it in
    // `next dev` just slows down every compile/HMR. Enabled per-phase below.
    reactCompiler: false,
    // Rewrite barrel imports to deep per-module imports so the compiler only
    // processes the icons/components actually used, not the whole package.
    optimizePackageImports: ['react-aria-components', 'lucide-react'],
  },
  // We use Biome via Lefthook; disable ESLint during builds.
  eslint: {
    ignoreDuringBuilds: true,
  },
  outputFileTracingRoot: path.join(__dirname, '../'),
  turbopack: {
    // harfbuzzjs (text shaping) imports Node's `module` on its Node-only path;
    // the browser bundle resolves it to an empty module.
    resolveAlias: {
      module: { browser: './src/lib/shims/emptyModule.js' },
    },
    rules: {
      '*.svg': {
        loaders: ['@svgr/webpack'],
        as: '*.js',
      },
    },
  },
  images: {
    qualities: [75, 100],
    remotePatterns: IMAGE_DOMAINS
      ? IMAGE_DOMAINS?.split(',').map((item) => {
          try {
            const url = new URL(item.trim());
            return {
              protocol: url.protocol.replace(':', ''),
              hostname: url.hostname,
              ...(url.port ? { port: url.port } : {}),
            };
          } catch {
            return { hostname: item.trim() };
          }
        })
      : [],
  },
};

const nextConfigForPhase = (phase) => ({
  ...nextConfig,
  experimental: {
    ...nextConfig.experimental,
    reactCompiler: phase === PHASE_PRODUCTION_BUILD,
    turbopackScopeHoisting: false,
  },
});

// Uploads source maps to Sentry at build time so stack traces show original
// source. Org, project and auth token come from SENTRY_ORG, SENTRY_PROJECT and
// SENTRY_AUTH_TOKEN (env or the git-ignored .env.sentry-build-plugin); if any
// is missing the upload is skipped and the build still succeeds.
export default withSentryConfig(nextConfigForPhase, {
  silent: !process.env.CI,
  widenClientFileUpload: true,
});
