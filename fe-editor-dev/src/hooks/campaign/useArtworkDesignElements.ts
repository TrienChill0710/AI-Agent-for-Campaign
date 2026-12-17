'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { ARTWORK_TEXTURE_STALE_MS } from '@/hooks/artwork/useArtworkTextureUrl';
import { campaignControllerListDefaultOptionSetsOptions } from '@/lib/api/@tanstack/react-query.gen';
import type { DefaultOptionSetResponseDto } from '@/lib/api/types.gen';
import {
  LAYOUTS_ELEMENT_ID,
  defaultDraftElementId,
  optionFromDefaultDraft,
} from '@/lib/campaign/campaignOptionSets';
import { resolvePageId } from '@/lib/campaign/campaignPageOrder';
import { toCampaignArtworkPages } from '@/lib/campaign/campaignSlotPages';
import { boundsInSquareOf, type DesignElementSource } from '@/lib/personalization/designElements';
import type { CampaignArtworkPage, DesignElement, LayerBounds } from '@/types/campaign.types';
import { type ArtworkPreviewPage, useArtworkPreviewSources } from './useArtworkPreviewSources';

function boundsByBoardOf(
  page: ArtworkPreviewPage | undefined,
  source: DesignElementSource | undefined,
): Record<string, LayerBounds> | undefined {
  if (!page || !source) return undefined;
  const byBoard: Record<string, LayerBounds> = {};
  for (const board of page.boards) {
    const bounds = source.placements[board.id]?.bounds;
    if (bounds) byBoard[board.id] = boundsInSquareOf(bounds, board);
  }
  return byBoard;
}

const EMPTY_DRAFTS: DefaultOptionSetResponseDto[] = [];

export function useArtworkDesignElements(
  artworkId: string | number | null | undefined,
  enabled = true,
) {
  const {
    pages: previewPages,
    artworkImage,
    isActive,
    isFetching,
  } = useArtworkPreviewSources(artworkId, enabled);
  const id = Number(artworkId);
  const { data: draftsResponse, isLoading: isDraftsLoading } = useQuery({
    ...campaignControllerListDefaultOptionSetsOptions({ path: { artworkId: id } }),
    enabled: isActive,
    staleTime: ARTWORK_TEXTURE_STALE_MS,
  });
  const drafts = draftsResponse?.data.optionSets ?? EMPTY_DRAFTS;
  const pages = useMemo<CampaignArtworkPage[]>(
    () =>
      previewPages.length > 0
        ? previewPages.map(({ id: pageId, name, sortOrder }) => ({ id: pageId, name, sortOrder }))
        : toCampaignArtworkPages(draftsResponse?.data.pages),
    [draftsResponse?.data.pages, previewPages],
  );

  const elements = useMemo<DesignElement[]>(
    () =>
      drafts.flatMap((draft) => {
        const elementId = defaultDraftElementId(draft);
        const draftOption = optionFromDefaultDraft(draft);
        const pageId = resolvePageId(draftOption.pageId, pages);
        const page = previewPages.find((item) => item.id === pageId);
        const source = page?.sources.find((item) => item.id === elementId);
        if (elementId !== LAYOUTS_ELEMENT_ID && !source) return [];
        return [
          {
            id: elementId,
            name: draft.name,
            type: draftOption.type,
            thumbnail: draftOption.thumbnail,
            boundsByBoard: boundsByBoardOf(page, source),
            layoutIds: draft.sourceLayoutIds.map(String),
            sharedLayerId: draft.sourceSharedLayerId,
            pageId,
            draftOption: { ...draftOption, sourceElementId: elementId },
          },
        ];
      }),
    [drafts, pages, previewPages],
  );

  return {
    elements,
    pages,
    previewPages,
    artworkImage,
    isLoading: isActive && (isFetching || isDraftsLoading),
  };
}
