import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { renderArtworkTexture } from '@/lib/artwork/artworkTexture';
import { withTimeout } from '@/lib/artwork/runtimePlugins/source';
import { uploadThumbnailDataUrl, withAbortTimeout } from '@/lib/artwork/thumbnailUpload';

const ARTWORK_THUMBNAIL_SIDE = 512;
const ARTWORK_THUMBNAIL_TIMEOUT_MS = 20_000;

let renderQueue: Promise<unknown> = Promise.resolve();

function renderThumbnailDataUrl(board: ArtworkLayoutItem): Promise<string> {
  const render = () =>
    withTimeout(
      renderArtworkTexture(board, {
        width: ARTWORK_THUMBNAIL_SIDE,
        height: ARTWORK_THUMBNAIL_SIDE,
      }).then(({ canvas }) => canvas.toDataURL('image/webp', 0.8)),
      'Artwork thumbnail render',
      ARTWORK_THUMBNAIL_TIMEOUT_MS,
    );
  const next = renderQueue.then(render);
  renderQueue = next.catch(() => undefined);
  return next;
}

export async function uploadArtworkThumbnail(
  board: ArtworkLayoutItem | null,
): Promise<string | undefined> {
  if (!board) return undefined;
  try {
    const dataUrl = await renderThumbnailDataUrl(board);
    return await withAbortTimeout(
      (signal) => uploadThumbnailDataUrl(dataUrl, 'artwork-thumbnail', signal),
      'Artwork thumbnail upload',
      ARTWORK_THUMBNAIL_TIMEOUT_MS,
    );
  } catch (error) {
    console.error('Failed to upload artwork thumbnail:', error);
    return undefined;
  }
}
