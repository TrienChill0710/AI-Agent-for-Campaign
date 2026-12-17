import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { isArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { getMaskBaseLayer } from '@makeit-pod/core/artwork/layers/object/tree';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { isArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { isArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import { personalizationDisplayName } from '@makeit-pod/core/personalization/layerPersonalization';
import { resolvePersonalizeMediaLabel } from '@makeit-pod/core/personalization/personalizeLayer';
import { toMediaPath } from '@makeit-pod/core/shared/mediaPath';
import once from 'lodash/once';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

export const MASK_BASE_LAYER_NAME = 'Mask layer';

export const DEFAULT_VECTOR_LAYER_NAME = 'Vector';

const SOURCE_CONFIG_KEYS = ['src', 'placeholderSrc', 'dynamicDefaultSrc'] as const;

export type LayerSiblings = readonly ArtworkPersistedLayer[] | null | undefined;

export interface LayerNameOptions {
  kindLabel: string;
  boardLayers?: LayerSiblings;
}

type NamedLayer = { name?: unknown; src?: unknown; config?: unknown };

const maskBaseIdsByBoard = new WeakMap<readonly ArtworkPersistedLayer[], ReadonlySet<string>>();

function collectMaskBaseIds(layers: readonly ArtworkPersistedLayer[], ids: Set<string>) {
  for (const layer of layers) {
    if (!isArtworkObjectLayer(layer)) continue;
    const base = getMaskBaseLayer(layer);
    if (base) ids.add(String(base.id));
    collectMaskBaseIds(layer.layers ?? [], ids);
  }
}

export function isMaskBaseLayerId(layerId: string, boardLayers: LayerSiblings): boolean {
  if (!boardLayers) return false;
  let ids = maskBaseIdsByBoard.get(boardLayers);
  if (!ids) {
    const collected = new Set<string>();
    collectMaskBaseIds(boardLayers, collected);
    maskBaseIdsByBoard.set(boardLayers, collected);
    ids = collected;
  }
  return ids.has(layerId);
}

export function isMaskBaseLayer(layer: ArtworkPersistedLayer, boardLayers: LayerSiblings): boolean {
  return 'id' in layer && isMaskBaseLayerId(String(layer.id), boardLayers);
}

function configOf(layer: NamedLayer): Record<string, unknown> {
  return (layer.config ?? {}) as Record<string, unknown>;
}

function isMediaLayer(layer: ArtworkPersistedLayer): boolean {
  return isArtworkImageLayer(layer) || isArtworkVectorLayer(layer);
}

function storedLayerName(layer: ArtworkPersistedLayer): string | null {
  const { name, config } = layer as NamedLayer;
  const configName = (config as { name?: unknown } | undefined)?.name;
  const candidates = isMediaLayer(layer) ? [configName, name] : [name, configName];
  return (
    candidates.find(
      (candidate): candidate is string => typeof candidate === 'string' && candidate.trim() !== '',
    ) ?? null
  );
}

const defaultTextLayerName = once(
  () => createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 0 }).name,
);

const defaultImageLayerName = once(
  () => createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 0 }).name ?? 'Image',
);

function defaultMediaLayerName(layer: ArtworkPersistedLayer): string {
  return isArtworkVectorLayer(layer) ? DEFAULT_VECTOR_LAYER_NAME : defaultImageLayerName();
}

function isOwnSource(layer: ArtworkPersistedLayer, name: string): boolean {
  const config = configOf(layer as NamedLayer);
  return [(layer as NamedLayer).src, ...SOURCE_CONFIG_KEYS.map((key) => config[key])].some(
    (src) =>
      typeof src === 'string' &&
      src.length > 0 &&
      (name === src || toMediaPath(name) === toMediaPath(src)),
  );
}

function isCreationName(layer: ArtworkPersistedLayer, name: string): boolean {
  if (isArtworkTextLayer(layer)) return name === defaultTextLayerName();
  if (!isMediaLayer(layer)) return false;
  return (
    name === defaultMediaLayerName(layer) ||
    name === resolvePersonalizeMediaLabel({ type: layer.type, config: { dynamic: true } }) ||
    name === resolvePersonalizeMediaLabel({ type: layer.type, config: { placeholder: true } }) ||
    isOwnSource(layer, name)
  );
}

function resolveShownStoredName(layer: ArtworkPersistedLayer): string | null {
  const name = storedLayerName(layer)?.trim() ?? null;
  return name === null || isCreationName(layer, name) ? null : name;
}

function boundAssetName(layer: ArtworkPersistedLayer): string | null {
  const library = configOf(layer as NamedLayer).library as { clipart?: unknown } | undefined;
  return typeof library?.clipart === 'string' ? library.clipart : null;
}

export function layerNameAfterSourceChange(
  layer: ArtworkPersistedLayer,
  assetName?: string,
): string {
  const stored = storedLayerName(layer)?.trim() ?? null;
  const isAutomatic =
    stored === null || isCreationName(layer, stored) || stored === boundAssetName(layer)?.trim();
  if (!isAutomatic) return stored;
  return assetName?.trim() || defaultMediaLayerName(layer);
}

export function isNamedByOwnSource(layer: ArtworkPersistedLayer): boolean {
  const stored = storedLayerName(layer);
  return stored !== null && isOwnSource(layer, stored.trim());
}

export function layerNamePatch(
  layer: ArtworkPersistedLayer,
  name: string,
): { name: string; config: Record<string, unknown> } {
  return { name, config: { ...configOf(layer as NamedLayer), name } };
}

export function hasLayerName(layer: ArtworkPersistedLayer, name: string): boolean {
  const { name: layerName, config } = layer as NamedLayer;
  return layerName === name && (config as { name?: unknown } | undefined)?.name === name;
}

function contentName(layer: ArtworkPersistedLayer): string | null {
  if (!isArtworkTextLayer(layer)) return null;
  const text = personalizationDisplayName(artworkLayerSet, layer as SelectableArtworkLayer);
  return text?.replace(/\s+/g, ' ').trim() || null;
}

export function resolveLayerName(
  layer: ArtworkPersistedLayer,
  { kindLabel, boardLayers }: LayerNameOptions,
): string {
  if (isMaskBaseLayer(layer, boardLayers)) return MASK_BASE_LAYER_NAME;
  return (
    resolveShownStoredName(layer) ??
    contentName(layer) ??
    resolvePersonalizeMediaLabel(layer) ??
    kindLabel
  );
}

export function resolveLayerSearchTerms(
  layer: ArtworkPersistedLayer,
  options: LayerNameOptions,
): string[] {
  return [
    resolveLayerName(layer, options),
    options.kindLabel,
    resolvePersonalizeMediaLabel(layer),
  ].filter((term): term is string => Boolean(term));
}
