/**
 * Loads a backend artwork (optionally overlaid with a recovered draft) into the
 * editor store and resets the "already persisted" baseline used by autosave.
 */

import type { ArtworkResponseDto } from '@/lib/api/types.gen';
import {
  artworkContentKey,
  mergeDraftIntoDocument,
  type ArtworkDocument,
} from '@makeit-pod/core/artwork/pages/artworkPages';
import { responseToPages } from '@makeit-pod/core/artwork/serialization/artworkPagesApiAdapter';
import { readArtworkDocument } from '@/lib/artwork/artworkDraftStorage';
import { clearLayerAspectLocks, remapLayerAspectLocks } from '@/lib/artwork/layerAspectLock';
import { fillSourceSizes } from '@/lib/artwork/sourceSizes';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { artworkLayerSet, isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { toCoreArtworkResponse } from '@/lib/artwork/core-dto-word-search-shim';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import { isArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';

type LayerGeometryKeys = Map<string, string>;

function collectLayerGeometryKeys(
  layers: readonly ArtworkPersistedLayer[],
  keys: LayerGeometryKeys,
): void {
  for (const layer of layers) {
    if (!isSelectableArtworkLayer(layer)) continue;
    keys.set(
      String(layer.id),
      [layer.zCoordinate, layer.xCoordinate, layer.yCoordinate, layer.width, layer.height]
        .map(Math.round)
        .join(':'),
    );
    if (isArtworkObjectLayer(layer)) collectLayerGeometryKeys(layer.layers, keys);
  }
}

function pageLayerGeometryKeys(page: ArtworkDocument['pages'][number]): LayerGeometryKeys {
  const keys: LayerGeometryKeys = new Map();
  for (const layout of page.layoutItems) collectLayerGeometryKeys(layout.layers ?? [], keys);
  return keys;
}

function uniqueIdsByKey(entries: [string, string][]): Map<string, string | null> {
  const ids = new Map<string, string | null>();
  for (const [id, key] of entries) ids.set(key, ids.has(key) ? null : id);
  return ids;
}

function carryLayerAspectLocks(previous: ArtworkDocument, next: ArtworkDocument): void {
  const nextPages = new Map(next.pages.map((page) => [page.id, pageLayerGeometryKeys(page)]));
  const targets = new Map<string, string>();
  for (const page of previous.pages) {
    const before = pageLayerGeometryKeys(page);
    const after = nextPages.get(page.id);
    if (!after) continue;
    const renamed = uniqueIdsByKey([...before].filter(([id]) => !after.has(id)));
    const created = uniqueIdsByKey([...after].filter(([id]) => !before.has(id)));
    for (const id of before.keys()) if (after.has(id)) targets.set(id, id);
    for (const [key, id] of renamed) {
      const serverId = created.get(key);
      if (id !== null && serverId) targets.set(id, serverId);
    }
  }
  remapLayerAspectLocks((layerId) => targets.get(layerId) ?? null);
}

/** Server artwork → editor document (no unsaved pages). */
export function artworkToDocument(
  artwork: ArtworkResponseDto,
  activePageId: number | null = null,
): ArtworkDocument {
  return {
    pages: responseToPages(artworkLayerSet, toCoreArtworkResponse(artwork)),
    activePageId,
    dirtyPageIds: [],
  };
}

/**
 * Hydrates the store from `artwork`, applying `draft` (unsaved pages from
 * IndexedDB) on top when given. `activePageId` keeps the user on the same
 * page when re-hydrating after a silent save.
 */
export function hydrateArtworkDocument(
  artwork: ArtworkResponseDto,
  options: {
    draft?: ArtworkDocument;
    activePageId?: number | null;
    keepLayerAspectLocks?: boolean;
  } = {},
): void {
  const serverDoc = artworkToDocument(artwork, options.activePageId ?? null);
  const doc = options.draft ? mergeDraftIntoDocument(serverDoc, options.draft) : serverDoc;
  const store = useArtworkEditorStore.getState();
  const previous = options.keepLayerAspectLocks ? readArtworkDocument() : null;
  store.hydrateDocument(doc);
  store.setThumbnailPageIds(
    (artwork.pages ?? []).filter((page) => page.thumbnail).map((page) => page.id),
  );
  if (previous) carryLayerAspectLocks(previous, doc);
  else clearLayerAspectLocks();
  // The server holds everything except the draft's pages: autosave skips that key.
  store.setPersistedContentKey(
    artworkContentKey(options.draft ? serverDoc : readArtworkDocument()),
  );
  void fillSourceSizes();
}
