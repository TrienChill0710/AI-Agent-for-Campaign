'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { OBJECT_LAYER_CONFIG_KEY } from '@makeit-pod/core/artwork/layers/object/wire';
import { isCanvasLayout } from '@makeit-pod/core/artwork/model/layoutPredicates';
import { responseToPages } from '@makeit-pod/core/artwork/serialization/artworkPagesApiAdapter';
import {
  ARTWORK_TEXTURE_STALE_MS,
  useArtworkTextureUrl,
} from '@/hooks/artwork/useArtworkTextureUrl';
import { artworkControllerFindOneOptions } from '@/lib/api/@tanstack/react-query.gen';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { toCoreArtworkResponse } from '@/lib/artwork/core-dto-word-search-shim';
import { pageThumbnailLayout } from '@/lib/artwork/pageThumbnailLayout';
import { useRuntimePluginsReady } from '@/hooks/artwork/useRuntimePluginsReady';
import {
  type DesignElementSource,
  listDesignElementSources,
} from '@/lib/personalization/designElements';

const NO_PAGES: ArtworkPreviewPage[] = [];

export interface ArtworkPreviewPage {
  id: number;
  name: string;
  sortOrder: number;
  boards: ArtworkLayoutItem[];
  sources: DesignElementSource[];
  previewBoard: ArtworkLayoutItem | null;
}

/** A group's id in the editor, kept in its `config`; the backend gives it another. */
const OBJECT_CLIENT_ID_KEY = `${OBJECT_LAYER_CONFIG_KEY}Id`;

export function useArtworkPreviewSources(
  artworkId: string | number | null | undefined,
  enabled = true,
) {
  const id = Number(artworkId);
  const isValid = Number.isInteger(id) && id > 0;
  const isActive = enabled && isValid;

  const { data: response, isLoading: isFetching } = useQuery({
    ...artworkControllerFindOneOptions({ path: { id } }),
    enabled: isActive,
    staleTime: ARTWORK_TEXTURE_STALE_MS,
  });
  const artwork = response?.data;
  const artworkImage = useArtworkTextureUrl(isActive ? id : null);

  // Reading the layers is synchronous: the runtime plugin versions they pin load first.
  const pluginsReady = useRuntimePluginsReady(artwork);

  const pages = useMemo(() => {
    if (!artwork || !pluginsReady) return NO_PAGES;
    const sharedIds = new Map<string, string | null | undefined>();
    const apiIds = new Map<string, string>();
    for (const layout of artwork.layouts ?? []) {
      for (const layer of layout.layers ?? []) {
        const { config } = layer as { config?: Record<string, unknown> | null };
        const clientId = config?.[OBJECT_CLIENT_ID_KEY];
        const id = typeof clientId === 'string' ? clientId : String(layer.id);
        sharedIds.set(id, layer.isShareLayer ? layer.sharedLayerId : null);
        if (id !== String(layer.id)) apiIds.set(id, String(layer.id));
      }
    }
    return responseToPages(artworkLayerSet, toCoreArtworkResponse(artwork)).map<ArtworkPreviewPage>(
      (page) => {
        const boards = page.layoutItems.filter((item) => !isCanvasLayout(item));
        return {
          id: page.id,
          name: page.name,
          sortOrder: page.sortOrder,
          boards,
          sources: listDesignElementSources(
            boards,
            (layerId) => sharedIds.get(layerId),
            (layerId) => apiIds.get(layerId),
          ),
          previewBoard: pageThumbnailLayout(boards),
        };
      },
    );
  }, [artwork, pluginsReady]);

  return {
    pages,
    artworkImage,
    isActive,
    isFetching: isActive && (isFetching || (!!artwork && !pluginsReady)),
  };
}
