import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import type { FontEngine } from '@makeit-pod/core/artwork/engines/font/fontEngine';
import { createMemoryFontEngine } from '@makeit-pod/core/artwork/engines/font/memory';
import { createHarfBuzzShaper } from '@makeit-pod/core/artwork/engines/font/shaper';
import { checkPluginImports, checkTextWarpPlugin } from '@makeit-pod/core/artwork/plugin/testkit';
import { acmeBulgeWarpDefinition } from '../data/definition';

const DATA_DIR = path.join(import.meta.dirname, '../data');
const FONT = path.join(process.cwd(), 'src/fonts/Inter_18pt-SemiBold.ttf');

let fontEngine: Pick<FontEngine, 'layoutText'>;

beforeAll(async () => {
  const buffer = fs.readFileSync(FONT);
  fontEngine = createMemoryFontEngine({
    shaper: createHarfBuzzShaper(await import('harfbuzzjs')),
    fonts: [
      {
        family: 'Inter',
        weight: 600,
        data: buffer.buffer.slice(
          buffer.byteOffset,
          buffer.byteOffset + buffer.length,
        ) as ArrayBuffer,
      },
    ],
  });
});

describe('acme.bulge text warp plugin', () => {
  it('meets the text warp plugin contract', async () => {
    expect(await checkTextWarpPlugin(acmeBulgeWarpDefinition, { fontEngine })).toEqual([]);
  });

  it('imports core only through the plugin API', () => {
    const sources = Object.fromEntries(
      fs
        .readdirSync(DATA_DIR)
        .filter((file) => file.endsWith('.ts'))
        .map((file) => [file, fs.readFileSync(path.join(DATA_DIR, file), 'utf8')]),
    );

    expect(checkPluginImports(sources)).toEqual([]);
  });
});
