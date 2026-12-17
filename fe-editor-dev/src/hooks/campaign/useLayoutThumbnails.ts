'use client';

import { useEffect, useMemo, useState } from 'react';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { renderArtworkTexture } from '@/lib/artwork/artworkTexture';
import type { ArtworkLayout } from '@/types/campaign.types';

const LAYOUT_THUMBNAIL_SIDE = 128;
const thumbnails = new WeakMap<ArtworkLayoutItem, Promise<string>>();

function thumbnailOf(board: ArtworkLayoutItem): Promise<string> {
  let thumbnail = thumbnails.get(board);
  if (!thumbnail) {
    thumbnail = renderArtworkTexture(board, {
      width: LAYOUT_THUMBNAIL_SIDE,
      height: LAYOUT_THUMBNAIL_SIDE,
    }).then(({ canvas }) => canvas.toDataURL('image/png'));
    thumbnail.catch(() => thumbnails.delete(board));
    thumbnails.set(board, thumbnail);
  }
  return thumbnail;
}

export function useLayoutThumbnails(
  boards: readonly ArtworkLayoutItem[],
  layoutIds: readonly string[] | null,
): ArtworkLayout[] {
  const wanted = useMemo(
    () => (layoutIds ? boards.filter((board) => layoutIds.includes(board.id)) : []),
    [boards, layoutIds],
  );
  const [urls, setUrls] = useState<ReadonlyMap<ArtworkLayoutItem, string>>(new Map());

  useEffect(() => {
    if (wanted.length < 2) return;
    let cancelled = false;
    const load = async () => {
      for (const board of wanted) {
        try {
          const url = await thumbnailOf(board);
          if (cancelled) return;
          setUrls((prev) => (prev.get(board) === url ? prev : new Map(prev).set(board, url)));
        } catch (error) {
          console.error('Failed to render layout thumbnail:', error);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [wanted]);

  return useMemo(
    () => boards.map((board) => ({ id: board.id, name: board.name, thumbnail: urls.get(board) })),
    [boards, urls],
  );
}
