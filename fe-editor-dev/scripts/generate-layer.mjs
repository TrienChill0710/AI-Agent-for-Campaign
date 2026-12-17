#!/usr/bin/env node
/**
 * Scaffold a new artwork layer kind as a layer plugin (core 1.x plugin API).
 *
 * Usage:
 *   pnpm gen:layer --kind=acme.badge
 *   pnpm gen:layer --kind=qrcode --type=QR_CODE --label="QR code"
 *
 * --kind   The kind key: lowercase words joined by "." or "-". A kind from outside the team
 *          carries its vendor namespace (acme.badge). Never rename a kind once layers of it
 *          are saved.
 * --type   The layer's `type` discriminator (default: the kind in UPPER_SNAKE_CASE).
 * --label  The name shown in menus and the layer tree (default: from the kind).
 *
 * What it does (idempotent: existing files are kept, composition lines added once):
 * - writes `src/layerPlugins/<kind>/` (see `scripts/layerPlugin/scaffold.mjs`): the data half
 *   (schema + ArtworkLayerKindMap declaration, defaults, bake, definition; core plugin API
 *   only), the UI half (canvas item, property panel, ArtworkLayerUI with an Element menu
 *   entry) and core's contract test
 * - adds the definition to `src/lib/artwork/layerSet.ts` and the UI to
 *   `src/components/artwork/editor/layerKinds.ts` (one line each)
 *
 * Then: replace the placeholder box (bake + canvas item) and panel with the kind's own, and
 * run `pnpm typecheck && pnpm lint && pnpm test src/layerPlugins/<kind>`.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  addToLayerSet,
  addToLayerUI,
  pluginNames,
  scaffoldFiles,
} from './layerPlugin/scaffold.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const LAYER_SET = 'src/lib/artwork/layerSet.ts';
const LAYER_KINDS = 'src/components/artwork/editor/layerKinds.ts';

function parseArgs(argv) {
  const args = {};
  for (const arg of argv) {
    const match = arg.match(/^--([^=]+)=(.*)$/);
    if (match) args[match[1]] = match[2];
  }
  return args;
}

function patch(file, edit) {
  const full = path.join(ROOT, file);
  const before = fs.readFileSync(full, 'utf8');
  const after = edit(before);
  if (after === before) {
    console.log(`  skip (already composed): ${file}`);
    return false;
  }
  fs.writeFileSync(full, after);
  console.log(`  patched: ${file}`);
  return true;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const names = pluginNames({ kind: args.kind, type: args.type, label: args.label });
  console.log(`\nLayer plugin kind="${names.kind}" type="${names.type}" label="${names.label}"\n`);

  const written = [];
  for (const [file, content] of Object.entries(scaffoldFiles(names))) {
    const full = path.join(ROOT, file);
    if (fs.existsSync(full)) {
      console.log(`  skip (exists): ${file}`);
      continue;
    }
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
    written.push(file);
    console.log(`  wrote: ${file}`);
  }
  if (patch(LAYER_SET, (source) => addToLayerSet(source, names))) written.push(LAYER_SET);
  if (patch(LAYER_KINDS, (source) => addToLayerUI(source, names))) written.push(LAYER_KINDS);

  if (written.length > 0) {
    execFileSync(path.join(ROOT, 'node_modules/.bin/biome'), ['format', '--write', ...written], {
      cwd: ROOT,
      stdio: 'inherit',
    });
  }

  console.log(`
Next:
  1) ${names.dir}/data/bake.ts and ui/Artwork${names.pascal}CanvasItem.tsx draw a placeholder box: draw the kind.
  2) ${names.dir}/ui/${names.pascal}PropertyPanel.tsx: the kind's controls (pure commands through updateLayer).
  3) pnpm typecheck && pnpm lint && pnpm test ${names.dir}
  4) The render server needs the same definition: list it in be-editor's layer set too.
`);
}

main();
