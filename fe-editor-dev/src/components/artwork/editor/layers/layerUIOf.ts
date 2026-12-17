'use client';

import type { RuntimeLayerKind } from '@makeit-pod/core/artwork/plugin/runtime/bridge';
import { runtimePluginIdOf } from '@makeit-pod/core/artwork/plugin/runtime/protocol';
import { layerUI } from '@/components/artwork/editor/layerKinds';
import type { LayerUIByKind } from '@/components/artwork/editor/layers/layerUI';
import { runtimeLayerUIOf } from '@/components/artwork/editor/layers/runtimePlugin/runtimeLayerUI';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

export type AnyArtworkLayerUI = LayerUIByKind[keyof LayerUIByKind];

/**
 * The UI of `kind`: its entry in `layerUI` (built-in and build-time kinds), or the shared
 * runtime UI for a runtime plugin kind installed in the layer set. Undefined for a kind the
 * set does not have.
 */
export function layerUIForKind(kind: string): AnyArtworkLayerUI | undefined {
  const built = (layerUI as Record<string, AnyArtworkLayerUI | undefined>)[kind];
  if (built) return built;
  if (runtimePluginIdOf(kind) === undefined) return undefined;
  const definition = artworkLayerSet.byKind(kind);
  return definition
    ? (runtimeLayerUIOf(definition as unknown as RuntimeLayerKind) as unknown as AnyArtworkLayerUI)
    : undefined;
}

/**
 * The UI of a layer's kind, or undefined for a layout and for a layer of a kind the
 * editor has no plugin for (kept as loaded, never drawn or edited).
 */
export function layerUIOf(layer: unknown): AnyArtworkLayerUI | undefined {
  const definition = artworkLayerSet.forLayer(layer);
  if (!definition || definition.kind === 'layout') return undefined;
  return layerUIForKind(definition.kind);
}
