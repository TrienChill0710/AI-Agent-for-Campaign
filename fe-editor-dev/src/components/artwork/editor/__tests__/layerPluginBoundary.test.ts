// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * A layer kind lives in its own folder (`src/layerPlugins/<kind>`) and says what it needs in
 * its definition and layer UI; shared code reads those and never names a kind. Adding a kind
 * then touches only its folder and the registration files below.
 */
const ROOT = join(__dirname, '../../../../..');
const SRC = join(ROOT, 'src');

const PLUGIN_KINDS = readdirSync(join(SRC, 'layerPlugins')).filter(
  (name) => name !== 'shared' && statSync(join(SRC, 'layerPlugins', name)).isDirectory(),
);

/** Where shared code that could special-case a kind lives. */
const SHARED_DIRS = [
  'src/components/artwork',
  'src/components/campaign',
  'src/hooks/artwork',
  'src/hooks/campaign',
  'src/lib/artwork',
  'src/lib/personalization',
  'src/stores',
];

/** The files that register the kinds: one line per kind, by design. */
const REGISTRATION = new Set([
  'src/lib/artwork/layerSet.ts',
  'src/components/artwork/editor/layerKinds.ts',
  'src/components/artwork/editor/layers/builtinLayerUI.ts',
]);

/**
 * Known exceptions, each with what it is waiting for. Do not add to this list: give the kind
 * a hook in its definition or layer UI instead.
 */
const EXCEPTIONS = new Set([
  // A linked calendar group opens the calendar panel; TODO: a layer UI hook for group panels.
  'src/stores/artworkEditorStore.ts',
]);

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === '__tests__' ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });

const kindsPattern = PLUGIN_KINDS.join('|');
const IMPORTS_A_KIND = new RegExp(
  `from '(@/layerPlugins/(${kindsPattern})|@makeit-pod/core/artwork/layers/(${kindsPattern}))\\b`,
);
const NAMES_A_KIND = new RegExp(`['"\`](${kindsPattern})['"\`]`);

const offenders = (test: RegExp) =>
  SHARED_DIRS.flatMap((dir) => sourceFiles(join(ROOT, dir)))
    .map((path) => relative(ROOT, path))
    .filter((path) => !REGISTRATION.has(path) && !EXCEPTIONS.has(path))
    .filter((path) => test.test(readFileSync(join(ROOT, path), 'utf8')));

describe('layer plugin boundary', () => {
  it('finds the plugin kinds', () => {
    expect(PLUGIN_KINDS).toEqual(expect.arrayContaining(['calendar', 'qrcode']));
  });

  it('keeps shared code from importing a kind', () => {
    expect(offenders(IMPORTS_A_KIND)).toEqual([]);
  });

  it('keeps shared code from naming a kind', () => {
    expect(offenders(NAMES_A_KIND)).toEqual([]);
  });
});
