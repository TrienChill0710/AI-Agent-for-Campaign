import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { QUICKJS_WASM_PATH, quickjsWasmUrl } from '../quickjsModule';

const sha256 = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');

describe('QuickJS wasm', () => {
  it('serves the exact wasm of the installed QuickJS version', () => {
    const require = createRequire(join(process.cwd(), 'package.json'));
    const pkgDir = dirname(require.resolve('@jitl/quickjs-wasmfile-release-sync/package.json'));
    const { version } = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));
    // Out of date? Run `node scripts/runtime-plugins/copy-quickjs-wasm.mjs`.
    expect(QUICKJS_WASM_PATH).toBe(`/vendor/quickjs/emscripten-module-${version}.wasm`);
    expect(sha256(join(process.cwd(), 'public', QUICKJS_WASM_PATH))).toBe(
      sha256(join(pkgDir, 'dist/emscripten-module.wasm')),
    );
  });

  it('is loaded by an absolute URL on the page origin, which a blob: worker can fetch', () => {
    expect(quickjsWasmUrl('http://localhost:3100')).toBe(
      `http://localhost:3100${QUICKJS_WASM_PATH}`,
    );
  });
});
