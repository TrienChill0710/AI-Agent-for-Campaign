// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '../../../..');
const PLUGINS = join(ROOT, 'src/layerPlugins');
const MOONPHASE = join(PLUGINS, 'moonphase');

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === '__tests__' ? [] : sourceFiles(path);
    return /\.(ts|tsx|css)$/.test(name) ? [path] : [];
  });

const OTHER_KINDS = readdirSync(PLUGINS).filter(
  (name) =>
    name !== 'moonphase' && name !== 'shared' && statSync(join(PLUGINS, name)).isDirectory(),
);

const offenders = (files: string[], pattern: RegExp) =>
  files
    .filter((path) => pattern.test(readFileSync(path, 'utf8')))
    .map((path) => relative(ROOT, path));

describe('moonphase stays independent of other kinds', () => {
  it('imports nothing from another kind', () => {
    const otherKind = new RegExp(
      `from '(@/layerPlugins/(${OTHER_KINDS.join('|')})|[^']*/starmap/|@makeit-pod/core/artwork/layers/)`,
    );
    expect(offenders(sourceFiles(MOONPHASE), otherKind)).toEqual([]);
  });

  it('uses no star map facet or component', () => {
    expect(offenders(sourceFiles(MOONPHASE), /STAR_MAP|StarMap/)).toEqual([]);
  });

  it('is imported by no other kind', () => {
    const others = OTHER_KINDS.flatMap((kind) => sourceFiles(join(PLUGINS, kind)));
    const starMap = sourceFiles(join(ROOT, 'src/components/artwork/editor/panels/starmap'));
    expect(offenders([...others, ...starMap], /layerPlugins\/moonphase/)).toEqual([]);
  });
});
