import type { QuickJSWASMModule } from 'quickjs-emscripten-core';

/**
 * QuickJS's wasm (`@jitl/quickjs-wasmfile-release-sync`, the variant core is tested with),
 * served from a fixed path: the bundler's own URL for it is relative, which the bake worker
 * (started from a `blob:` URL) cannot resolve. Copied by
 * `scripts/runtime-plugins/copy-quickjs-wasm.mjs`; a unit test checks it matches the package.
 */
export const QUICKJS_WASM_PATH = '/vendor/quickjs/emscripten-module-0.32.0.wasm';

/** The wasm's absolute URL on `origin`. */
export function quickjsWasmUrl(origin: string): string {
  return new URL(QUICKJS_WASM_PATH, origin).href;
}

/**
 * A fresh QuickJS module, one per sandbox (core's `newModule`), on the main thread or in the
 * bake worker alike. Tests (Node) load the package's wasm from disk.
 */
export async function newQuickJSModule(): Promise<QuickJSWASMModule> {
  const [{ newQuickJSWASMModuleFromVariant, newVariant }, variant] = await Promise.all([
    import('quickjs-emscripten-core'),
    import('@jitl/quickjs-wasmfile-release-sync'),
  ]);
  if (process.env.NODE_ENV === 'test' || typeof location === 'undefined') {
    return newQuickJSWASMModuleFromVariant(variant.default);
  }
  return newQuickJSWASMModuleFromVariant(
    newVariant(variant.default, { wasmLocation: quickjsWasmUrl(location.origin) }),
  );
}
