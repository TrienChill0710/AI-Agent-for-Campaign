/**
 * Pure half of `pnpm gen:layer`: the names, files and composition-file edits of a new layer
 * kind written as a layer plugin (core `plugin/api`). See `scripts/generate-layer.mjs`.
 *
 * A plugin lives in `src/layerPlugins/<kind>/`:
 * - `data/`: schema (+ the `ArtworkLayerKindMap` declaration), defaults, bake, definition.
 *   Imports core only through `@makeit-pod/core/artwork/plugin/api`, so it can move to a
 *   package the render server installs too.
 * - `ui/`: canvas item, property panel and the kind's `ArtworkLayerUI`.
 * - `__tests__/plugin.test.ts`: core's contract checks (`checkLayerPlugin`, `checkPluginImports`).
 * It is composed with one line in `src/lib/artwork/layerSet.ts` (definition) and one in
 * `src/components/artwork/editor/layerKinds.ts` (UI).
 */

const KIND = /^[a-z][a-z0-9]*(?:[.-][a-z][a-z0-9]*)*$/;

/**
 * Every name derived from a kind (`acme.badge` → `acmeBadge`, `AcmeBadge`, `ACME_BADGE`).
 * @param {{ kind: string, type?: string, label?: string }} options
 */
export function pluginNames({ kind, type, label }) {
  if (!KIND.test(kind ?? '')) {
    throw new Error(
      `Invalid kind "${kind}": use lowercase words joined by "." or "-" (e.g. acme.badge)`,
    );
  }
  const words = kind.split(/[.-]/);
  const camel = words
    .map((word, i) => (i === 0 ? word : word[0].toUpperCase() + word.slice(1)))
    .join('');
  const sentence = words.join(' ');
  return {
    kind,
    camel,
    pascal: camel[0].toUpperCase() + camel.slice(1),
    type: type ?? words.join('_').toUpperCase(),
    idPrefix: kind,
    label: label ?? sentence[0].toUpperCase() + sentence.slice(1),
    dir: `src/layerPlugins/${kind}`,
  };
}

const schema = (
  n,
) => `import type { ArtworkLayerModelBase } from '@makeit-pod/core/artwork/plugin/api';

/** A ${n.label} layer as the editor holds it. */
export interface Artwork${n.pascal}Layer extends ArtworkLayerModelBase {
  type: '${n.type}';
  opacity: number;
  transform: { flipX: boolean; flipY: boolean };
  ${n.camel}: { color: string };
}

export function isArtwork${n.pascal}Layer(layer: unknown): layer is Artwork${n.pascal}Layer {
  return (layer as { type?: unknown } | null)?.type === '${n.type}';
}

// The kind joins every kind-keyed type of core (SelectableArtworkLayer, ArtworkLayerKind, ...).
declare module '@makeit-pod/core/artwork/plugin/kinds' {
  interface ArtworkLayerKindMap {
    '${n.kind}': Artwork${n.pascal}Layer;
  }
}
`;

const defaults = (n) => `import { generateLayerId } from '@makeit-pod/core/artwork/plugin/api';
import type { Artwork${n.pascal}Layer } from './schema';

export const ${n.camel.toUpperCase()}_ID_PREFIX = '${n.idPrefix}';
export const DEFAULT_${n.type}_COLOR = '#E5E7EB';

export function createDefault${n.pascal}Layer({
  x,
  y,
  zCoordinate,
  width = 200,
  height = 200,
}: {
  x: number;
  y: number;
  zCoordinate: number;
  width?: number;
  height?: number;
}): Artwork${n.pascal}Layer {
  return {
    id: generateLayerId(${n.camel.toUpperCase()}_ID_PREFIX),
    type: '${n.type}',
    name: '${n.label}',
    xCoordinate: x,
    yCoordinate: y,
    width,
    height,
    zCoordinate,
    rotation: 0,
    opacity: 100,
    transform: { flipX: false, flipY: false },
    ${n.camel}: { color: DEFAULT_${n.type}_COLOR },
  };
}
`;

const bake = (n) => `import {
  aboutCentre,
  type LayerBaker,
  type RenderNode,
  toRenderColor,
} from '@makeit-pod/core/artwork/plugin/api';
import type { Artwork${n.pascal}Layer } from './schema';

/**
 * ${n.label} layer → RenderSpec node, drawn the same as the canvas item: a filled box,
 * rotated and flipped about its centre. Replace with the kind's real drawing.
 */
export const bake${n.pascal}Layer: LayerBaker<Artwork${n.pascal}Layer> = (layer) => {
  const { xCoordinate: x, yCoordinate: y, width, height } = layer;
  return {
    kind: 'path',
    transform: aboutCentre(
      x + width / 2,
      y + height / 2,
      layer.rotation,
      layer.transform.flipX,
      layer.transform.flipY,
    ),
    opacity: layer.opacity / 100,
    composite: 'source-over',
    d: [
      { type: 'M', x, y },
      { type: 'L', x: x + width, y },
      { type: 'L', x: x + width, y: y + height },
      { type: 'L', x, y: y + height },
      { type: 'Z' },
    ],
    fillRule: 'nonzero',
    fill: { type: 'solid', color: toRenderColor(layer.${n.camel}.color, 100) },
  } satisfies RenderNode;
};
`;

const definition = (n) => `import {
  type ArtworkLayerPluginDefinition,
  generateLayerId,
  PLUGIN_API_VERSION,
  parseTransform,
} from '@makeit-pod/core/artwork/plugin/api';
import { ${n.camel.toUpperCase()}_ID_PREFIX, DEFAULT_${n.type}_COLOR } from './defaults';
import { type Artwork${n.pascal}Layer, isArtwork${n.pascal}Layer } from './schema';

/**
 * The ${n.label} kind (\`${n.kind}\`). Core saves the frame, name, id and visibility; \`toApi\`
 * writes the rest of the layer into its \`config\` and \`fromApi\` reads it back.
 */
export const ${n.camel}LayerDefinition = {
  kind: '${n.kind}',
  type: '${n.type}',
  idPrefix: ${n.camel.toUpperCase()}_ID_PREFIX,
  isLayer: isArtwork${n.pascal}Layer,
  extraComparatorFields: ['${n.camel}.color', 'transform.flipX', 'transform.flipY'],
  apiVersion: PLUGIN_API_VERSION,
  fromApi: (layer) => {
    const config = layer.config ?? {};
    const own = (config.${n.camel} ?? {}) as { color?: unknown };
    return {
      id: generateLayerId(${n.camel.toUpperCase()}_ID_PREFIX, layer.id),
      type: '${n.type}',
      name: typeof config.name === 'string' ? config.name : undefined,
      xCoordinate: layer.xCoordinate ?? 0,
      yCoordinate: layer.yCoordinate ?? 0,
      width: layer.width ?? 1,
      height: layer.height ?? 1,
      zCoordinate: layer.zCoordinate ?? 1,
      rotation: layer.rotation ?? 0,
      opacity: layer.opacity ?? 100,
      serverId: typeof layer.id === 'number' ? layer.id : undefined,
      transform: parseTransform(config.transform, { flipX: false, flipY: false }),
      ${n.camel}: { color: typeof own.color === 'string' ? own.color : DEFAULT_${n.type}_COLOR },
    };
  },
  toApi: (layer) => ({
    transform: { ...layer.transform },
    ${n.camel}: { color: layer.${n.camel}.color },
  }),
  load: async () => ({ bake: (await import('./bake')).bake${n.pascal}Layer }),
} as const satisfies ArtworkLayerPluginDefinition<Artwork${n.pascal}Layer, '${n.kind}'>;
`;

const canvasItem = (n) => `'use client';

import { memo } from 'react';
import { Rect } from 'react-konva';
import ArtworkLayerFrame from '@/components/artwork/editor/layers/shared/ArtworkLayerFrame';
import { createLayerPropsComparator } from '@/components/artwork/editor/layers/shared/createLayerPropsComparator';
import type { CanvasItemProps } from '@/components/artwork/editor/layers/shared/types';
import type { Artwork${n.pascal}Layer } from '../data/schema';

const MIN_SIZE = 40;

export default memo(function Artwork${n.pascal}CanvasItem({
  layoutId,
  layer,
  isSelected,
  isMultiSelected = false,
  ancestorRotation = 0,
  onSelect,
  onDragStart,
  onDragEndSelect,
  onDragStateChange,
  onLayerDragMove,
  onSnapDragMove,
  onContextMenu,
  zoom,
}: CanvasItemProps<Artwork${n.pascal}Layer>) {
  return (
    <ArtworkLayerFrame
      layoutId={layoutId}
      layer={layer}
      isSelected={isSelected}
      isMultiSelected={isMultiSelected}
      ancestorRotation={ancestorRotation}
      minSize={MIN_SIZE}
      onSelect={onSelect}
      onDragStart={onDragStart}
      onDragEndSelect={onDragEndSelect}
      onDragStateChange={onDragStateChange}
      onLayerDragMove={onLayerDragMove}
      onSnapDragMove={onSnapDragMove}
      onContextMenu={onContextMenu}
      zoom={zoom}
    >
      {({ width, height }) => <Rect width={width} height={height} fill={layer.${n.camel}.color} />}
    </ArtworkLayerFrame>
  );
}, createLayerPropsComparator(['${n.camel}.color', 'transform.flipX', 'transform.flipY']));
`;

const propertyPanel = (n) => `'use client';

import type React from 'react';
import { useId } from 'react';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import PropertyPanelShell from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import ArtworkLayerTransformSection from '@/components/artwork/editor/panels/shared/LayerTransformSection';
import ColorPicker from '@/components/system/ColorPicker/ColorPicker';
import { useSelectedLayer } from '@/hooks/artwork/editor/useSelectedLayer';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

export default function ${n.pascal}PropertyPanel(): React.ReactElement | null {
  const { selectedLayoutId, selectedLayer } = useSelectedLayer('${n.kind}');
  const updateLayer = useArtworkEditorStore((state) => state.updateLayer);
  const colorLabelId = useId();
  if (!selectedLayoutId || !selectedLayer) return null;

  return (
    <PropertyPanelShell
      title='${n.label}'
      ariaLabel='${n.label} properties'
      designTab={
        <>
          <ArtworkLayerTransformSection layoutId={selectedLayoutId} layer={selectedLayer} />
          <PanelSection title={<span id={colorLabelId}>Color</span>}>
            <ColorPicker
              labelId={colorLabelId}
              value={selectedLayer.${n.camel}.color}
              onChange={(color) =>
                updateLayer(selectedLayoutId, selectedLayer.id, (layer: typeof selectedLayer) => ({
                  ...layer,
                  ${n.camel}: { ...layer.${n.camel}, color },
                }))
              }
            />
          </PanelSection>
        </>
      }
      personalizeTab={null}
    />
  );
}
`;

const uiIndex = (n) => `'use client';

import { Square } from 'lucide-react';
import type { ArtworkLayerUI } from '@/components/artwork/editor/layers/layerUI';
import { createDefault${n.pascal}Layer } from '../data/defaults';
import Artwork${n.pascal}CanvasItem from './Artwork${n.pascal}CanvasItem';
import ${n.pascal}PropertyPanel from './${n.pascal}PropertyPanel';

/** The editor half of the ${n.label} kind, composed in \`components/artwork/editor/layerKinds\`. */
export const ${n.camel}LayerUI = {
  kind: '${n.kind}',
  label: '${n.label}',
  icon: Square,
  CanvasItem: Artwork${n.pascal}CanvasItem,
  PropertyPanel: ${n.pascal}PropertyPanel,
  insert: {
    group: 'element',
    card: { bgColor: '#f4f4f5', iconBgColor: '#e4e4e7', textColor: '#52525b' },
    create: (_board, placement) =>
      createDefault${n.pascal}Layer({
        x: Math.round(placement.x),
        y: Math.round(placement.y),
        zCoordinate: 0,
        width: Math.round(placement.width),
        height: Math.round(placement.height),
      }),
  },
} satisfies ArtworkLayerUI<'${n.kind}'>;
`;

const contractTest = (n) => `import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkLayerPlugin, checkPluginImports } from '@makeit-pod/core/artwork/plugin/testkit';
import { createDefault${n.pascal}Layer } from '../data/defaults';
import { ${n.camel}LayerDefinition } from '../data/definition';

const DATA_DIR = path.resolve(import.meta.dirname, '../data');

describe('the ${n.kind} layer plugin', () => {
  it('holds the core plugin contract', async () => {
    const layer = createDefault${n.pascal}Layer({ x: 10, y: 20, zCoordinate: 1 });
    const edited = {
      ...layer,
      name: 'Edited',
      rotation: 30,
      opacity: 60,
      transform: { flipX: true, flipY: false },
      ${n.camel}: { color: '#FF0000' },
    };

    expect(await checkLayerPlugin(${n.camel}LayerDefinition, { layers: [layer, edited] })).toEqual([]);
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
`;

/** The plugin's files, by repository path. */
export function scaffoldFiles(n) {
  return {
    [`${n.dir}/data/schema.ts`]: schema(n),
    [`${n.dir}/data/defaults.ts`]: defaults(n),
    [`${n.dir}/data/bake.ts`]: bake(n),
    [`${n.dir}/data/definition.ts`]: definition(n),
    [`${n.dir}/ui/Artwork${n.pascal}CanvasItem.tsx`]: canvasItem(n),
    [`${n.dir}/ui/${n.pascal}PropertyPanel.tsx`]: propertyPanel(n),
    [`${n.dir}/ui/index.ts`]: uiIndex(n),
    [`${n.dir}/__tests__/plugin.test.ts`]: contractTest(n),
  };
}

/** Index of the brace closing the object literal that opens at \`open\`. */
function closingBrace(source, open) {
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  throw new Error('Unbalanced braces in composition file');
}

function addImport(source, line) {
  if (source.includes(line)) return source;
  const imports = [...source.matchAll(/^import [\s\S]*?;\n/gm)];
  const end = imports.length ? imports.at(-1).index + imports.at(-1)[0].length : 0;
  return `${source.slice(0, end)}${line}\n${source.slice(end)}`;
}

/** Adds the plugin definition to \`createLayerSet({ ...BUILTIN_LAYERS })\` (once). */
export function addToLayerSet(source, n) {
  const entry = `'${n.kind}': ${n.camel}LayerDefinition`;
  if (source.includes(entry)) return source;
  const call = source.indexOf('createLayerSet(');
  if (call === -1) throw new Error('No createLayerSet( call in the layer set file');
  const open = source.indexOf('{', call);
  const close = closingBrace(source, open);
  const body = source.slice(open + 1, close).replace(/[\s,]*$/, '');
  const next = `${source.slice(0, open + 1)}${body}, ${entry} ${source.slice(close)}`;
  return addImport(
    next,
    `import { ${n.camel}LayerDefinition } from '@/layerPlugins/${n.kind}/data/definition';`,
  );
}

/** Adds the plugin UI to \`createLayerUISet(artworkLayerSet, { ...BUILTIN_LAYER_UI })\` (once). */
export function addToLayerUI(source, n) {
  const entry = `'${n.kind}': ${n.camel}LayerUI`;
  if (source.includes(entry)) return source;
  const call = source.indexOf('createLayerUISet(');
  if (call === -1) throw new Error('No createLayerUISet( call in the layer kinds file');
  const open = source.indexOf('{', call);
  const close = closingBrace(source, open);
  const body = source.slice(open + 1, close).replace(/[\s,]*$/, '');
  const next = `${source.slice(0, open + 1)}${body},\n  ${entry},\n${source.slice(close)}`;
  return addImport(next, `import { ${n.camel}LayerUI } from '@/layerPlugins/${n.kind}/ui';`);
}
