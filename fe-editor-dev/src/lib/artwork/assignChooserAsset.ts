import toast from '@/components/system/Toast/Toast';
import type { LibraryAssetChoice } from '@/hooks/artwork/editor/useLibraryAssetItems';
import { findLayerInLayout } from '@makeit-pod/core/artwork/queries/findLayerInLayouts';
import { createLatestTokens } from '@/lib/artwork/latestTokens';
import {
  bindLibraryAssetConfig,
  bindLibraryColorConfig,
  type LibraryAssetRef,
  resolveColorLibraryId,
} from '@makeit-pod/core/personalization/library';
import { isSharedLayer, readSharedLayerFields } from '@makeit-pod/core/artwork/model/sharedLayer';
import {
  confirmSharedLayerLibrary,
  type SharedLayerLibraryAction,
  type SharedLayerLibraryKind,
} from '@/lib/artwork/confirmSharedLayerLibrary';
import { inspectImageSource } from '@/lib/artwork/imageSource';
import { inspectVectorSource } from '@/lib/artwork/vectorSource';
import type { AssetChooserTarget } from '@/stores/artwork/assetChooserStore';
import {
  type ArtworkVectorLayer,
  isArtworkVectorLayer,
} from '@makeit-pod/core/artwork/layers/vector/schema';
import {
  type ArtworkImageLayer,
  isArtworkImageLayer,
} from '@makeit-pod/core/artwork/layers/image/schema';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { layerNameAfterSourceChange, layerNamePatch } from '@/lib/artwork/layerName';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

/** A library image (or vector, below); `id` is its catalog id, kept on the layer as `assetId`. */
export type ImageAssetSource = LibraryAssetRef & { id?: number; src: string };

type ColorAssetSource = LibraryAssetRef & { id: number; fill: ArtworkColor };

export type VectorAssetSource = ImageAssetSource & { isMonochrome?: boolean };

const claimLatestImageAssignment = createLatestTokens();
const claimLatestVectorAssignment = createLatestTokens();

const liveLayer = <T extends SelectableArtworkLayer>(
  layoutId: string,
  layerId: string,
  matches: (layer: SelectableArtworkLayer) => layer is T,
) =>
  findLayerInLayout(
    artworkLayerSet,
    useArtworkEditorStore.getState().layoutItems,
    layoutId,
    layerId,
    matches,
  );

type SharedTwin<T> = { layoutId: string; layer: T };

function sharedTwinsOf<T extends SelectableArtworkLayer>(
  source: T,
  matches: (layer: SelectableArtworkLayer) => layer is T,
): SharedTwin<T>[] {
  const { sharedLayerId } = readSharedLayerFields(source);
  if (!isSharedLayer(source) || !sharedLayerId) return [];
  const twins: SharedTwin<T>[] = [];
  const collect = (layoutId: string, layers: readonly unknown[]) => {
    for (const layer of layers) {
      if (!artworkLayerSet.isSelectable(layer)) continue;
      if (
        layer.id !== source.id &&
        matches(layer) &&
        isSharedLayer(layer) &&
        readSharedLayerFields(layer).sharedLayerId === sharedLayerId
      ) {
        twins.push({ layoutId, layer });
      }
      const children = (layer as { layers?: unknown }).layers;
      if (Array.isArray(children)) collect(layoutId, children);
    }
  };
  for (const item of useArtworkEditorStore.getState().layoutItems) {
    collect(item.id, item.layers ?? []);
  }
  return twins;
}

const assetLibraryIdOf = (config: Record<string, unknown> | undefined): number | null => {
  const id = (config?.library as { id?: unknown } | undefined)?.id;
  return typeof id === 'number' ? id : null;
};

async function resolveSharedTargets<T extends ArtworkImageLayer | ArtworkVectorLayer>(
  kind: SharedLayerLibraryKind,
  twins: SharedTwin<T>[],
  nextLibraryId: number | undefined,
  action: SharedLayerLibraryAction = 'update',
): Promise<SharedTwin<T>[] | null> {
  const libraryIdOf = kind === 'color' ? resolveColorLibraryId : assetLibraryIdOf;
  const outOfSync = twins.some(
    ({ layer }) => libraryIdOf(layer.config) !== (nextLibraryId ?? null),
  );
  if (!outOfSync) return [];
  return (await confirmSharedLayerLibrary(kind, twins.length + 1, action)) ? twins : null;
}

const isLibraryMediaLayer = (
  layer: SelectableArtworkLayer,
): layer is ArtworkImageLayer | ArtworkVectorLayer =>
  isArtworkImageLayer(layer) || isArtworkVectorLayer(layer);

export async function confirmSharedLibraryRemoval(
  kind: SharedLayerLibraryKind,
  layoutId: string,
  layerId: string,
): Promise<SharedTwin<ArtworkImageLayer | ArtworkVectorLayer>[] | null> {
  const layer = liveLayer(layoutId, layerId, isLibraryMediaLayer);
  if (!layer) return [];
  const matches = isArtworkImageLayer(layer) ? isArtworkImageLayer : isArtworkVectorLayer;
  return resolveSharedTargets(kind, sharedTwinsOf(layer, matches), undefined, 'remove');
}

export async function applyImageAssetToLayer(
  layoutId: string,
  layer: ArtworkImageLayer,
  asset: ImageAssetSource,
): Promise<boolean> {
  const ticket = claimLatestImageAssignment(layer.id);
  const size = await inspectImageSource(asset.src);
  if (!ticket.isLatest()) return false;
  ticket.finish();
  const current = liveLayer(layoutId, layer.id, isArtworkImageLayer);
  if (!current) return false;

  const named = layerNamePatch(
    { ...current, config: bindLibraryAssetConfig(current.config, asset) },
    layerNameAfterSourceChange(current, asset.name),
  );
  useArtworkEditorStore.getState().updateLayerBounds(layoutId, current.id, {
    ...named,
    src: asset.src,
    config: { ...named.config, customDynamicImage: true },
    assetId: asset.id,
    artworkAssetId: undefined,
    naturalWidth: size?.width,
    naturalHeight: size?.height,
  });
  return true;
}

export async function applyVectorAssetToLayer(
  layoutId: string,
  layer: ArtworkVectorLayer,
  asset: VectorAssetSource,
): Promise<boolean> {
  const ticket = claimLatestVectorAssignment(layer.id);
  const finish = (applied: boolean) => {
    ticket.finish();
    return applied;
  };

  const vector = await inspectVectorSource(asset.src);
  if (!vector) {
    if (ticket.isLatest()) {
      toast.danger('Could not display this vector. The file may not be a valid SVG.');
    }
    return finish(false);
  }
  if (!ticket.isLatest()) return false;
  const current = liveLayer(layoutId, layer.id, isArtworkVectorLayer);
  if (!current) return finish(false);

  const store = useArtworkEditorStore.getState();
  store.replaceVectorSource(layoutId, current.id, {
    src: asset.src,
    assetId: asset.id,
    artworkAssetId: undefined,
    naturalWidth: vector.size?.width ?? current.width,
    naturalHeight: vector.size?.height ?? current.height,
    isMonochrome: asset.isMonochrome === true,
  });
  store.updateLayerBounds(
    layoutId,
    current.id,
    layerNamePatch(
      { ...current, config: bindLibraryAssetConfig(current.config, asset) },
      layerNameAfterSourceChange(current, asset.name),
    ),
  );
  return finish(true);
}

function applyColorAssetToLayer(
  layoutId: string,
  layer: ArtworkVectorLayer,
  asset: ColorAssetSource,
): void {
  const store = useArtworkEditorStore.getState();
  store.setVectorFill(layoutId, layer.id, asset.fill);
  store.updateLayerBounds(layoutId, layer.id, {
    config: bindLibraryColorConfig(layer.config, asset),
  });
}

export async function assignChooserAsset(
  target: AssetChooserTarget,
  choice: LibraryAssetChoice,
): Promise<boolean> {
  if (target.kind === 'color') {
    const layer = liveLayer(target.layoutId, target.layerId, isArtworkVectorLayer);
    if (!layer || !choice.fill) return false;
    const twins = await resolveSharedTargets(
      'color',
      sharedTwinsOf(layer, isArtworkVectorLayer),
      choice.libraryId,
    );
    if (!twins) return false;
    const asset = { ...choice, fill: choice.fill };
    applyColorAssetToLayer(target.layoutId, layer, asset);
    for (const twin of twins) applyColorAssetToLayer(twin.layoutId, twin.layer, asset);
    useArtworkEditorStore.getState().commitCanvas();
    return true;
  }
  if (!choice.src) return false;

  if (target.kind === 'image') {
    const layer = liveLayer(target.layoutId, target.layerId, isArtworkImageLayer);
    if (!layer) return false;
    const twins = await resolveSharedTargets(
      'library',
      sharedTwinsOf(layer, isArtworkImageLayer),
      choice.libraryId,
    );
    if (!twins || !(await applyImageAssetToLayer(target.layoutId, layer, choice))) return false;
    await Promise.all(
      twins.map((twin) => applyImageAssetToLayer(twin.layoutId, twin.layer, choice)),
    );
  } else {
    const layer = liveLayer(target.layoutId, target.layerId, isArtworkVectorLayer);
    if (!layer) return false;
    const twins = await resolveSharedTargets(
      'library',
      sharedTwinsOf(layer, isArtworkVectorLayer),
      choice.libraryId,
    );
    if (!twins || !(await applyVectorAssetToLayer(target.layoutId, layer, choice))) return false;
    await Promise.all(
      twins.map((twin) => applyVectorAssetToLayer(twin.layoutId, twin.layer, choice)),
    );
  }

  useArtworkEditorStore.getState().commitCanvas();
  return true;
}
