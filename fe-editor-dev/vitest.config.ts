import svgr from 'vite-plugin-svgr';
import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig, type Plugin } from 'vitest/config';

export default defineConfig({
  // `svgr` mirrors the `@svgr/webpack` rule in `next.config.mjs`, so a `.svg`
  // import is a React component in tests just as it is in the app. Without it
  // Vite resolves `.svg` to a data-URL string and rendering one throws.
  //
  // `include` is required: the plugin only transforms `?react` suffixed imports
  // by default, while the Next.js loader transforms every `.svg`.
  //
  // The cast reconciles types only: `vite-tsconfig-paths` declares an open
  // `vite: "*"` peer and resolves Vite 8's types, while Vitest 3 builds against
  // Vite 7. Both plugins run correctly — only their `Plugin` types differ.
  plugins: [tsconfigPaths() as Plugin, svgr({ include: '**/*.svg' }) as Plugin],
  // tsconfig sets `jsx: "preserve"` for Next.js, which esbuild honors — leaving
  // JSX untransformed in tests. Override it here so `.test.tsx` files can run.
  esbuild: { jsx: 'automatic' },
  // `@makeit-pod/core` is inlined so `vi.mock` of a library it imports (opentype.js)
  // reaches core's own imports too; dedupe keeps core and the app on one copy of the
  // library, including when core is `pnpm link`ed from a local checkout.
  resolve: { dedupe: ['opentype.js'] },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}', 'scripts/**/__tests__/*.test.ts'],
    server: { deps: { inline: ['@makeit-pod/core'] } },
    css: false,
    // The view suites drive long `userEvent` click sequences — a single test can
    // legitimately take a few seconds in jsdom, and several run in parallel. The
    // 5s default left them passing or failing on machine speed alone; these
    // tests assert on behavior, so their budget should not double as a
    // performance benchmark.
    testTimeout: 30_000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/stores/**', 'src/lib/artwork/**', 'src/hooks/artwork/**'],
    },
  },
});
