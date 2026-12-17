#!/usr/bin/env node
/**
 * Copies QuickJS's wasm (`@jitl/quickjs-wasmfile-release-sync`) to
 * `public/vendor/quickjs/emscripten-module-<version>.wasm`, the fixed URL the editor's
 * runtime plugin sandboxes load it from (`lib/artwork/runtimePlugins/quickjsModule.ts`).
 * The bundler's own URL for it is relative, which a Web Worker started from a `blob:` URL
 * cannot resolve. Run again after upgrading the package; a unit test checks the copy.
 *
 *   node scripts/runtime-plugins/copy-quickjs-wasm.mjs
 */
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(join(root, 'package.json'));
const pkgDir = dirname(require.resolve('@jitl/quickjs-wasmfile-release-sync/package.json'));
const { version } = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));
const target = join(root, 'public/vendor/quickjs', `emscripten-module-${version}.wasm`);
mkdirSync(dirname(target), { recursive: true });
copyFileSync(join(pkgDir, 'dist/emscripten-module.wasm'), target);
console.log(`copied QuickJS ${version} wasm to ${target}`);
