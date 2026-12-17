import { BUILTIN_LAYERS, createLayerSet } from '@makeit-pod/core/artwork/layers/layerSet';
import type { LayerSet } from '@makeit-pod/core/artwork/layers/types';
import type { LayerServicesMap } from '@makeit-pod/core/artwork/plugin/kinds';
import type { RuntimeLayerKind } from '@makeit-pod/core/artwork/plugin/runtime/bridge';
import { isShareableLayer } from '@makeit-pod/core/artwork/model/sharedLayer';
import { reportLayerPluginError } from '@/lib/artwork/layerPluginErrors';
import { loadStarMapCatalog } from '@/lib/artwork/starMap/catalog';
import { fetchTimezoneOffset } from '@/lib/artwork/starMap/timezone';
import { calendarCampaign } from '@/layerPlugins/calendar/data/campaign';
import { calendarLayerDefinition } from '@/layerPlugins/calendar/data/definition';
import { moonphaseCampaign } from '@/layerPlugins/moonphase/data/campaign';
import { moonphaseLayerDefinition } from '@/layerPlugins/moonphase/data/definition';
import type { LayerCampaign } from '@/lib/artwork/layerCampaign';

/**
 * The kinds the editor is built with: every kind core ships plus the reviewed build-time
 * plugins. A build-time plugin is added here (its definition, and its bake services if it
 * declares any) and in `components/artwork/editor/layerKinds` (its UI); the render server's
 * set lists the same kinds, see core's `docs/layer-plugin-spec.md`.
 */
const BUILD_TIME_LAYERS = {
  ...BUILTIN_LAYERS,
  calendar: calendarLayerDefinition,
  moonphase: moonphaseLayerDefinition,
};

const LAYER_CAMPAIGNS: Readonly<Record<string, LayerCampaign>> = {
  calendar: calendarCampaign,
  moonphase: moonphaseCampaign,
};

const LAYER_SET_OPTIONS = { onPluginError: reportLayerPluginError };

const createArtworkLayerSet = (runtimeKinds: readonly RuntimeLayerKind[]): LayerSet =>
  createLayerSet(
    {
      ...BUILD_TIME_LAYERS,
      ...Object.fromEntries(runtimeKinds.map((kind) => [kind.kind, kind])),
    },
    LAYER_SET_OPTIONS,
  );

let currentSet = createArtworkLayerSet([]);
let setVersion = 0;
const setListeners = new Set<() => void>();

/**
 * The editor's layer kinds, data half: the build-time kinds plus the runtime plugin kinds
 * installed so far (`installRuntimeLayerKinds`, see `lib/artwork/runtimePlugins`). One
 * object for the whole session that reads the current set on every call, so a kind
 * installed after a module took it is still found. Core functions that dispatch on kind
 * take this set first.
 */
export const artworkLayerSet: LayerSet = {
  get definitions() {
    return currentSet.definitions;
  },
  get textWarps() {
    return currentSet.textWarps;
  },
  byKind: (kind) => currentSet.byKind(kind),
  byType: (type) => currentSet.byType(type),
  forLayer: (layer) => currentSet.forLayer(layer),
  forApiLayer: (layer) => currentSet.forApiLayer(layer),
  isUnknownKind: (layer) => currentSet.isUnknownKind(layer),
  isSelectable: (layer): layer is Parameters<LayerSet['kindOf']>[0] =>
    currentSet.isSelectable(layer),
  kindOf: (layer) => currentSet.kindOf(layer),
  isBuiltIn: (definition) => currentSet.isBuiltIn(definition),
  loadBaker: (definition) => currentSet.loadBaker(definition),
  guard: (definition, stage, layerId, run, fallback) =>
    currentSet.guard(definition, stage, layerId, run, fallback),
  reportError: (error) => currentSet.reportError(error),
};

/**
 * Makes `kinds` the runtime plugin kinds of `artworkLayerSet` (replacing the ones installed
 * before) and returns the kinds it took. A kind the set refuses (its type or id prefix taken
 * by another kind) is left out and passed to `onRefused`; the others still install.
 */
export function installRuntimeLayerKinds(
  kinds: readonly RuntimeLayerKind[],
  onRefused?: (kind: RuntimeLayerKind, error: unknown) => void,
): RuntimeLayerKind[] {
  let accepted: RuntimeLayerKind[] = [];
  let next: LayerSet;
  try {
    next = createArtworkLayerSet(kinds);
    accepted = [...kinds];
  } catch {
    // Find the culprits one by one: each kind is kept when the set still builds with it.
    next = createArtworkLayerSet([]);
    for (const kind of kinds) {
      try {
        next = createArtworkLayerSet([...accepted, kind]);
        accepted.push(kind);
      } catch (error) {
        onRefused?.(kind, error);
      }
    }
  }
  currentSet = next;
  setVersion += 1;
  for (const listener of setListeners) listener();
  return accepted;
}

/** Calls `listener` whenever the layer set's kinds change; returns the unsubscribe. */
export function subscribeArtworkLayerSet(listener: () => void): () => void {
  setListeners.add(listener);
  return () => {
    setListeners.delete(listener);
  };
}

/** Raised on every `installRuntimeLayerKinds`: a snapshot for `useSyncExternalStore`. */
export function artworkLayerSetVersion(): number {
  return setVersion;
}

/**
 * The bake services of each kind (`BakeServices.layerServices`). Kept here rather than in
 * the layer UI: lib bakes boards too (thumbnails on save) and must not load the editor UI.
 * `satisfies` fails when a kind declares services the editor does not provide.
 */
export const artworkLayerServices = {
  starmap: { catalog: loadStarMapCatalog, timezoneOffset: fetchTimezoneOffset },
} satisfies LayerServicesMap;

/** The editor's text warps (Special Text types); core functions that read a warp take it first. */
export const artworkTextWarps = artworkLayerSet.textWarps;

/** `true` for any content layer the set recognises (not a layout). */
export const isSelectableArtworkLayer = artworkLayerSet.isSelectable;

/** The kind of a content layer, `'image'` when the set does not recognise it. */
export const getArtworkLayerKind = artworkLayerSet.kindOf;

/** `true` for a layer whose kind declares `shareable` (and whose `shareable.when` accepts it). */
export const isShareableArtworkLayer = (layer: Parameters<typeof isShareableLayer>[1]) =>
  isShareableLayer(artworkLayerSet, layer);

export function layerCampaignOf(layer: unknown): LayerCampaign | undefined {
  const kind = artworkLayerSet.forLayer(layer)?.kind;
  return kind ? LAYER_CAMPAIGNS[kind] : undefined;
}

export function campaignOptionItemThumbnail(capability: string, value: string): string | undefined {
  for (const campaign of Object.values(LAYER_CAMPAIGNS)) {
    const thumbnail = campaign.optionItemThumbnail?.(capability, value);
    if (thumbnail) return thumbnail;
  }
  return undefined;
}
