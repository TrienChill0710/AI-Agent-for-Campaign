import { OBJECT_LAYER_CONFIG_KEY } from '@makeit-pod/core/artwork/layers/object/wire';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import {
  liftPersonalizationFromConfig,
  lowerPersonalizationIntoConfig,
  type PersonalizeWireKeys,
  type WireLayer,
} from '@/lib/artwork/layerPersonalizationWire';

const isPersonalizeWireKeys = (value: unknown): value is PersonalizeWireKeys =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as { enabled?: unknown }).enabled === 'string' &&
  Object.values(value).every((key) => typeof key === 'string');

/**
 * The `personalize` keys of the kind a layer DTO is read by, when its `wire` keeps the block in
 * its `shape` (QR code, Word Search, Word Cloud, Calendar…). Core moves it out of `config` only
 * for image and vector layers; for these kinds it keeps the block in `config`, so the save lifts
 * it from the DTOs core built and the load lowers it back before core reads the response.
 */
function personalizeWireOf(dto: WireLayer): PersonalizeWireKeys | undefined {
  const personalize = artworkLayerSet.forApiLayer(dto)?.wire?.shape.personalize;
  return isPersonalizeWireKeys(personalize) ? personalize : undefined;
}

/** The flat `config` key core keeps an object's child layers under (`objectLayer.layers`). */
const OBJECT_CHILDREN_WIRE_KEY = `${OBJECT_LAYER_CONFIG_KEY}Layers`;

type MapLayer = (layer: WireLayer, keys: PersonalizeWireKeys) => WireLayer;

/** `layers` with `map` applied to each layer whose kind has `personalize` keys, object children included. */
function mapLayers<T>(layers: readonly T[], map: MapLayer): T[] {
  return layers.map((layer) => {
    if (!layer || typeof layer !== 'object') return layer;
    const dto = layer as WireLayer;
    const wire = personalizeWireOf(dto);
    const mapped = wire ? map(dto, wire) : dto;
    const children = mapped.config?.[OBJECT_CHILDREN_WIRE_KEY];
    if (!Array.isArray(children)) return mapped as T;
    return {
      ...mapped,
      config: { ...mapped.config, [OBJECT_CHILDREN_WIRE_KEY]: mapLayers(children, map) },
    } as T;
  });
}

function mapLayouts<T extends { layers?: readonly unknown[] }>(
  layouts: readonly T[],
  map: MapLayer,
): T[] {
  return layouts.map((layout) =>
    layout.layers ? { ...layout, layers: mapLayers(layout.layers, map) } : layout,
  );
}

/** Save: layer DTOs built by core, with the personalize blocks moved onto `personalization`. */
export const liftLayerPersonalization = <T>(layers: readonly T[]): T[] =>
  mapLayers(layers, liftPersonalizationFromConfig);

/** Save: layout DTOs built by core (create or update), each layer lifted as above. */
export const liftLayoutsLayerPersonalization = <T extends { layers?: readonly unknown[] }>(
  layouts: readonly T[],
): T[] => mapLayouts(layouts, liftPersonalizationFromConfig);

/** Load: response layers with `personalization` written back into `config` for core. */
export const lowerLayerPersonalization = <T>(layers: readonly T[]): T[] =>
  mapLayers(layers, lowerPersonalizationIntoConfig);

/** Load: response layouts, each layer lowered as above. */
export const lowerLayoutsLayerPersonalization = <T extends { layers?: readonly unknown[] }>(
  layouts: readonly T[],
): T[] => mapLayouts(layouts, lowerPersonalizationIntoConfig);
